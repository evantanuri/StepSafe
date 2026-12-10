import {
  DESTINATIONS_PER_PAGE,
  DESTINATIONS_TIMEOUT_MS,
  INTEGRATION_BASE_URL,
  IS_INTEGRATION_DEMO,
  TRIP_PLAN_TIMEOUT_MS,
} from '../config/env';
import { DEMO_DESTINATIONS_RESPONSE, DEMO_TRIP_PLAN_RESPONSE } from '../mocks/integrationFixtures';
import type {
  Departure,
  Destination,
  DestinationList,
  RawDeparturePreview,
  RawDestination,
  RawReview,
  RawSourceResult,
  Review,
  SourceOutcome,
  TripPlan,
  TripPlanInput,
  UpstreamState,
} from '../types/integration';
import { clockFromIso, formatOpenHours } from '../utils/destinations';
import { readCache, writeCache } from './cache';

// Klien layanan integrasi Tugas 3 (CuliNear dan BerangkatPas lewat server kita).
// Ketahanan berlapis:
// 1. Layanan integrasi sendiri memakai timeout 8 detik dan cache 15 menit ke mitra,
//    lalu menandai tiap sumber live, cached, stale_cache, atau unavailable.
// 2. Aplikasi memakai timeout lebih panjang dan menyimpan salinan per sumber, jadi
//    satu mitra gagal tidak menghapus data mitra lain, dan aplikasi tidak crash
//    walaupun layanan integrasinya yang mati.

let simulatePartnerOutage = false;

/** Mode uji untuk demo dan laporan testing: semua panggilan mitra dianggap gagal. */
export function setSimulatedPartnerOutage(enabled: boolean): void {
  simulatePartnerOutage = enabled;
}

export function isSimulatedPartnerOutage(): boolean {
  return simulatePartnerOutage;
}

type FailureReason = 'timeout' | 'network' | 'http' | 'invalid' | 'simulated';

const FAILURE_MESSAGES: Record<FailureReason, string> = {
  timeout: 'Layanan integrasi terlalu lama merespons.',
  network: 'Layanan integrasi tidak dapat dijangkau.',
  http: 'Layanan integrasi sedang bermasalah.',
  invalid: 'Respons layanan integrasi tidak dapat dibaca.',
  simulated: 'Layanan mitra tidak tersedia (mode uji).',
};

export class IntegrationError extends Error {
  constructor(public readonly reason: FailureReason) {
    super(FAILURE_MESSAGES[reason]);
    this.name = 'IntegrationError';
  }
}

function failureMessage(error: unknown): string {
  return error instanceof IntegrationError ? error.message : FAILURE_MESSAGES.network;
}

export interface IntegrationTransport {
  isDemo: boolean;
  getDestinations: (perPage: number, signal: AbortSignal) => Promise<unknown>;
  postTripPlan: (body: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>;
}

async function fetchJson(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new IntegrationError('network');
  }
  if (!response.ok) throw new IntegrationError('http');
  try {
    return await response.json();
  } catch {
    throw new IntegrationError('invalid');
  }
}

export function createHttpTransport(baseUrl: string): IntegrationTransport {
  const base = baseUrl.replace(/\/+$/, '');
  return {
    isDemo: false,
    getDestinations: (perPage, signal) =>
      fetchJson(`${base}/destinations?perPage=${perPage}`, {
        headers: { Accept: 'application/json' },
        signal,
      }),
    postTripPlan: (body, signal) =>
      fetchJson(`${base}/trip-plan`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      }),
  };
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('aborted'));
    });
  });
}

/** Data contoh berbentuk respons asli, dipakai selama URL integrasi belum ada. */
export const demoTransport: IntegrationTransport = {
  isDemo: true,
  getDestinations: async (_perPage, signal) => {
    await delay(300, signal);
    return DEMO_DESTINATIONS_RESPONSE;
  },
  postTripPlan: async (_body, signal) => {
    await delay(400, signal);
    return DEMO_TRIP_PLAN_RESPONSE;
  },
};

const defaultTransport: IntegrationTransport = IS_INTEGRATION_DEMO
  ? demoTransport
  : createHttpTransport(INTEGRATION_BASE_URL);

/** Batas waktu tetap berlaku walaupun transport mengabaikan AbortSignal. */
async function withTimeout<T>(run: (signal: AbortSignal) => Promise<T>, timeoutMs: number): Promise<T> {
  if (simulatePartnerOutage) throw new IntegrationError('simulated');
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new IntegrationError('timeout'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([run(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Pemeta (anti-corruption layer) ----------

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

export function mapDestination(raw: unknown): Destination | null {
  if (!isObject(raw)) return null;
  const item = raw as Partial<RawDestination>;
  const name = typeof item.name === 'string' ? item.name.trim() : '';
  const { latitude, longitude } = item;
  if (!name || typeof item.id !== 'string') return null;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return {
    id: item.id,
    name,
    category: typeof item.category === 'string' ? item.category : '',
    address: item.address || item.city || '',
    latitude,
    longitude,
    openHours: formatOpenHours(typeof item.open_hours === 'string' ? item.open_hours : null),
    accessibilityFacilities: stringList(item.accessibility_facilities),
    generalFacilities: stringList(item.general_facilities),
    description: typeof item.description === 'string' ? item.description : '',
  };
}

export function mapDeparture(raw: unknown): Departure | null {
  if (!isObject(raw)) return null;
  const item = raw as Partial<RawDeparturePreview>;
  const departAt = typeof item.departAt === 'string' ? clockFromIso(item.departAt) : null;
  const arrivalAt = typeof item.arrivalAt === 'string' ? clockFromIso(item.arrivalAt) : null;
  const numbers = [item.totalMinutes, item.routeMinutes, item.weatherMinutes, item.bufferMinutes];
  if (!departAt || !arrivalAt || !numbers.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return null;
  }
  return {
    departAt,
    arrivalAt,
    totalMinutes: item.totalMinutes as number,
    routeMinutes: item.routeMinutes as number,
    weatherMinutes: item.weatherMinutes as number,
    bufferMinutes: item.bufferMinutes as number,
    isApproximation: typeof item.estimate === 'string' && item.estimate !== '',
  };
}

export function mapReviews(raw: unknown): Review[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.flatMap((entry): Review[] => {
    if (!isObject(entry)) return [];
    const item = entry as Partial<RawReview>;
    if (typeof item.id !== 'string' || typeof item.komentar !== 'string') return [];
    const rating = typeof item.rating === 'number' ? Math.min(5, Math.max(1, Math.round(item.rating))) : 0;
    return [
      {
        id: item.id,
        author: typeof item.penulis === 'string' && item.penulis.trim() ? item.penulis.trim() : 'Anonim',
        rating,
        comment: item.komentar.trim(),
      },
    ];
  });
}

// ---------- Status per sumber ----------

const FRESH_STATES: UpstreamState[] = ['live', 'cached'];

async function fromCache<T>(key: string, message: string): Promise<SourceOutcome<T>> {
  const cached = await readCache<T>(key);
  if (cached) return { view: 'stale', data: cached.data, savedAt: cached.savedAt, message };
  return { view: 'unavailable', data: null, message };
}

/**
 * Terjemahkan status satu sumber dari layanan integrasi menjadi yang ditampilkan.
 * Salinan di perangkat hanya ditulis dari data segar, sehingga sumber yang
 * gagal tidak pernah menimpa data baik yang tersimpan.
 */
async function resolveSource<T>(
  raw: RawSourceResult<unknown> | null | undefined,
  map: (data: unknown) => T | null,
  cacheKey: string,
  partnerName: string,
): Promise<SourceOutcome<T>> {
  const downMessage = `${partnerName} sedang tidak dapat dijangkau.`;
  if (!isObject(raw)) return fromCache<T>(cacheKey, downMessage);
  const data = raw.data === null || raw.data === undefined ? null : map(raw.data);
  if (data !== null && FRESH_STATES.includes(raw.state)) {
    await writeCache(cacheKey, data);
    return { view: 'live', data, savedAt: raw.savedAt };
  }
  if (data !== null && raw.state === 'stale_cache') {
    return { view: 'stale', data, savedAt: raw.savedAt, message: downMessage };
  }
  return fromCache<T>(cacheKey, downMessage);
}

// ---------- API publik ----------

const DESTINATIONS_CACHE_KEY = 'integration/destinations';

/**
 * Semua tempat CuliNear diambil sekali. Jarak, filter, dan pencarian dihitung
 * di perangkat (lihat utils/destinations), sesuai permintaan CuliNear agar
 * endpoint tidak dipanggil berulang setiap render atau ketikan.
 */
export async function loadDestinations(
  transport: IntegrationTransport = defaultTransport,
  timeoutMs: number = DESTINATIONS_TIMEOUT_MS,
): Promise<DestinationList> {
  try {
    const body = await withTimeout(
      (signal) => transport.getDestinations(DESTINATIONS_PER_PAGE, signal),
      timeoutMs,
    );
    if (!isObject(body) || !Array.isArray(body.destinations)) throw new IntegrationError('invalid');
    const source: RawSourceResult<unknown> = {
      source: 'culinear',
      state: body.status as UpstreamState,
      savedAt: typeof body.savedAt === 'string' ? body.savedAt : undefined,
      data: body.status === 'unavailable' ? null : body.destinations,
    };
    const destinations = await resolveSource(
      source,
      (data) =>
        Array.isArray(data)
          ? data.map(mapDestination).filter((item): item is Destination => item !== null)
          : null,
      DESTINATIONS_CACHE_KEY,
      'CuliNear',
    );
    return { isDemo: transport.isDemo, destinations };
  } catch (error) {
    return {
      isDemo: transport.isDemo,
      destinations: await fromCache<Destination[]>(DESTINATIONS_CACHE_KEY, failureMessage(error)),
    };
  }
}

export function tripPlanKey(input: TripPlanInput): string {
  return [
    input.tempatId,
    input.origin.lat.toFixed(4),
    input.origin.lng.toFixed(4),
    input.date,
    input.arrivalTime,
    input.mode,
  ].join('|');
}

/** Jam berangkat (BerangkatPas) dan ulasan disabilitas (CuliNear) untuk satu tujuan. */
export async function loadTripPlan(
  input: TripPlanInput,
  transport: IntegrationTransport = defaultTransport,
  timeoutMs: number = TRIP_PLAN_TIMEOUT_MS,
): Promise<TripPlan> {
  const departureKey = `integration/departure/${tripPlanKey(input)}`;
  const reviewsKey = `integration/reviews/${input.tempatId}`;
  try {
    const body = await withTimeout(
      (signal) =>
        transport.postTripPlan(
          {
            origin: input.origin,
            destination: input.destination,
            tempat_id: input.tempatId,
            date: input.date,
            arrivalTime: input.arrivalTime,
            mode: input.mode,
          },
          signal,
        ),
      timeoutMs,
    );
    if (!isObject(body) || !isObject(body.sources)) throw new IntegrationError('invalid');
    const sources = body.sources as Record<string, RawSourceResult<unknown> | null>;
    const [departure, reviews] = await Promise.all([
      resolveSource(sources.berangkatpas, mapDeparture, departureKey, 'BerangkatPas'),
      resolveSource(sources.culinear_reviews, mapReviews, reviewsKey, 'CuliNear'),
    ]);
    return { isDemo: transport.isDemo, departure, reviews };
  } catch (error) {
    const message = failureMessage(error);
    const [departure, reviews] = await Promise.all([
      fromCache<Departure>(departureKey, message),
      fromCache<Review[]>(reviewsKey, message),
    ]);
    return { isDemo: transport.isDemo, departure, reviews };
  }
}
