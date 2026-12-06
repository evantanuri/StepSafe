import { PARTNER_TIMEOUT_MS } from '../config/env';
import { DEMO_HEALTH_FACILITIES, DEMO_TOURISM_DESTINATIONS } from '../mocks/partnerDestinations';
import { readCache, writeCache } from './cache';

// Lapisan integrasi tujuan dari kelompok mitra (Tugas 3).
// Setiap sumber dimuat terpisah dengan timeout dan fallback cache, sehingga
// satu mitra yang mati tidak menghapus data mitra lain dan aplikasi tidak crash.
//
// STATUS: kontrak API mitra belum disepakati. PARTNER_SOURCES masih memakai
// sumber contoh (isDemo: true). Setelah kontrak ada, ganti dengan
// createHttpSource(...) tanpa perlu mengubah layar.

export type DestinationType = 'faskes' | 'wisata';

export interface PartnerDestination {
  id: string;
  name: string;
  type: DestinationType;
  latitude: number;
  longitude: number;
  address?: string;
  description?: string;
}

export interface PartnerSource {
  id: string;
  title: string;
  type: DestinationType;
  /** Nama kelompok mitra sesuai API Registry. */
  groupName: string;
  isDemo: boolean;
  fetchDestinations: (signal: AbortSignal) => Promise<PartnerDestination[]>;
}

export type SourceStatus = 'live' | 'cache' | 'error';

export interface SourceResult {
  sourceId: string;
  title: string;
  type: DestinationType;
  groupName: string;
  isDemo: boolean;
  status: SourceStatus;
  items: PartnerDestination[];
  /** Waktu data diambil dari mitra (ISO). Kosong jika belum pernah berhasil. */
  savedAt?: string;
  errorMessage?: string;
}

let simulatePartnerOutage = false;

/** Mode uji untuk demo dan laporan testing: semua mitra dianggap mati. */
export function setSimulatedPartnerOutage(enabled: boolean): void {
  simulatePartnerOutage = enabled;
}

export function isSimulatedPartnerOutage(): boolean {
  return simulatePartnerOutage;
}

function abortableDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('aborted'));
    });
  });
}

function createDemoSource(
  config: Omit<PartnerSource, 'fetchDestinations' | 'isDemo'>,
  items: PartnerDestination[],
): PartnerSource {
  return {
    ...config,
    isDemo: true,
    fetchDestinations: async (signal) => {
      await abortableDelay(300, signal);
      return items;
    },
  };
}

function isValidDestination(item: PartnerDestination | null): item is PartnerDestination {
  return (
    item !== null &&
    typeof item.name === 'string' &&
    item.name.trim() !== '' &&
    Number.isFinite(item.latitude) &&
    Number.isFinite(item.longitude) &&
    Math.abs(item.latitude) <= 90 &&
    Math.abs(item.longitude) <= 180
  );
}

export interface HttpSourceConfig extends Omit<PartnerSource, 'fetchDestinations' | 'isDemo'> {
  url: string;
  headers?: Record<string, string>;
  /** Ambil array item dari body respons mitra. */
  extractItems: (body: unknown) => unknown[];
  /** Terjemahkan satu item mitra ke model StepSafe (anti-corruption layer). */
  mapItem: (raw: unknown) => PartnerDestination | null;
}

/** Sumber HTTP nyata. Dipakai setelah kontrak mitra atau layanan integrasi tersedia. */
export function createHttpSource(config: HttpSourceConfig): PartnerSource {
  const { url, headers, extractItems, mapItem, ...meta } = config;
  return {
    ...meta,
    isDemo: false,
    fetchDestinations: async (signal) => {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', ...headers },
        signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body: unknown = await response.json();
      return extractItems(body).map(mapItem).filter(isValidDestination);
    },
  };
}

export const PARTNER_SOURCES: PartnerSource[] = [
  createDemoSource(
    {
      id: 'faskes',
      title: 'Fasilitas kesehatan',
      type: 'faskes',
      groupName: 'Mitra Health (belum ditetapkan)',
    },
    DEMO_HEALTH_FACILITIES,
  ),
  createDemoSource(
    {
      id: 'wisata',
      title: 'Destinasi wisata',
      type: 'wisata',
      groupName: 'Mitra Tourism (belum ditetapkan)',
    },
    DEMO_TOURISM_DESTINATIONS,
  ),
];

const cacheKey = (sourceId: string) => `partner/${sourceId}`;

function describeFailure(error: unknown, timedOut: boolean): string {
  if (timedOut) return 'Layanan mitra terlalu lama merespons.';
  if (error instanceof Error && error.message === 'SIMULATED_OUTAGE') {
    return 'Layanan mitra tidak tersedia (mode uji).';
  }
  return 'Layanan mitra sedang tidak dapat dijangkau.';
}

export async function loadSource(
  source: PartnerSource,
  timeoutMs: number = PARTNER_TIMEOUT_MS,
): Promise<SourceResult> {
  const base = {
    sourceId: source.id,
    title: source.title,
    type: source.type,
    groupName: source.groupName,
    isDemo: source.isDemo,
  };
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  // Tetap berhenti saat timeout walaupun sumber mengabaikan AbortSignal.
  const timeoutPromise = new Promise<never>((_, reject) => {
    controller.signal.addEventListener('abort', () => reject(new Error('TIMEOUT')));
  });

  try {
    if (simulatePartnerOutage) throw new Error('SIMULATED_OUTAGE');
    const items = await Promise.race([source.fetchDestinations(controller.signal), timeoutPromise]);
    const savedAt = new Date().toISOString();
    await writeCache(cacheKey(source.id), items);
    return { ...base, status: 'live', items, savedAt };
  } catch (error) {
    const errorMessage = describeFailure(error, timedOut);
    const cached = await readCache<PartnerDestination[]>(cacheKey(source.id));
    if (cached && Array.isArray(cached.data)) {
      return { ...base, status: 'cache', items: cached.data, savedAt: cached.savedAt, errorMessage };
    }
    return { ...base, status: 'error', items: [], errorMessage };
  } finally {
    clearTimeout(timer);
  }
}

/** Tidak pernah reject: setiap sumber mengembalikan statusnya sendiri. */
export function loadAllSources(sources: PartnerSource[] = PARTNER_SOURCES): Promise<SourceResult[]> {
  return Promise.all(sources.map((source) => loadSource(source)));
}
