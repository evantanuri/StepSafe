import Constants from 'expo-constants';
import {
  GEOCODER_BASE_URL,
  GEOCODER_MIN_INTERVAL_MS,
  GEOCODER_TIMEOUT_MS,
  MAP_PAGE_ORIGIN,
} from '../config/env';
import { readCache, writeCache } from './cache';

// Pencarian lokasi (geocoding) lewat Nominatim, API publik OpenStreetMap.
// Kepatuhan kebijakan Nominatim:
// - Dipanggil hanya saat pengguna menekan Cari, tidak pernah per ketikan (tanpa autocomplete).
// - Jeda minimal antarpermintaan dari aplikasi ini di atas 1 detik.
// - Header User-Agent dan Referer menyebut aplikasi StepSafe.
// - Hasil disimpan per kata kunci, jadi kata kunci yang sama tidak dikirim ulang.
// - Atribusi ditampilkan di layar pencarian.

export const MIN_QUERY_LENGTH = 3;
const RESULT_LIMIT = 6;
// Kotak sekitar Bandung Raya: hasil di dalamnya diutamakan, bukan dibatasi.
const BANDUNG_VIEWBOX = '107.45,-6.80,107.80,-7.05';

export interface PlaceResult {
  id: string;
  /** Nama singkat, misalnya "Gedung Sate". */
  name: string;
  /** Alamat lengkap dari Nominatim. */
  address: string;
  latitude: number;
  longitude: number;
}

type GeocodingFailure = 'timeout' | 'network' | 'http' | 'rate_limited' | 'invalid';

const MESSAGES: Record<GeocodingFailure, string> = {
  timeout: 'Pencarian lokasi terlalu lama merespons. Coba lagi.',
  network: 'Pencarian lokasi tidak dapat dijangkau. Periksa koneksi internet.',
  http: 'Layanan pencarian lokasi sedang bermasalah. Coba lagi nanti.',
  rate_limited: 'Terlalu banyak pencarian. Tunggu sebentar lalu coba lagi.',
  invalid: 'Hasil pencarian lokasi tidak dapat dibaca.',
};

export class GeocodingError extends Error {
  constructor(public readonly reason: GeocodingFailure) {
    super(MESSAGES[reason]);
    this.name = 'GeocodingError';
  }
}

/** Kata kunci dinormalkan agar "Gedung  Sate" dan "gedung sate" memakai cache yang sama. */
export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function buildSearchUrl(query: string, baseUrl: string = GEOCODER_BASE_URL): string {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: String(RESULT_LIMIT),
    countrycodes: 'id',
    'accept-language': 'id',
    viewbox: BANDUNG_VIEWBOX,
  });
  return `${baseUrl}/search?${params.toString()}`;
}

function userAgent(): string {
  const version = Constants.expoConfig?.version ?? 'dev';
  return `StepSafe/${version} (aplikasi tugas II3140 PAWM K01; ${MAP_PAGE_ORIGIN})`;
}

export function mapPlaces(raw: unknown): PlaceResult[] {
  if (!Array.isArray(raw)) throw new GeocodingError('invalid');
  return raw.flatMap((entry): PlaceResult[] => {
    if (typeof entry !== 'object' || entry === null) return [];
    const item = entry as Record<string, unknown>;
    const latitude = Number(item.lat);
    const longitude = Number(item.lon);
    const address = typeof item.display_name === 'string' ? item.display_name : '';
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !address) return [];
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : address.split(',')[0];
    return [{ id: String(item.place_id ?? `${latitude},${longitude}`), name, address, latitude, longitude }];
  });
}

let lastRequestAt = 0;

/** Hanya untuk test: setel ulang jeda antarpermintaan. */
export function resetGeocodingThrottle(): void {
  lastRequestAt = 0;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function throttle(): Promise<void> {
  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < GEOCODER_MIN_INTERVAL_MS) await wait(GEOCODER_MIN_INTERVAL_MS - elapsed);
  lastRequestAt = Date.now();
}

/**
 * Cari tempat berdasarkan teks. Kata kunci yang pernah dicari diambil dari cache
 * tanpa memanggil Nominatim lagi.
 */
export async function searchPlaces(query: string, timeoutMs: number = GEOCODER_TIMEOUT_MS): Promise<PlaceResult[]> {
  const normalized = normalizeQuery(query);
  if (normalized.length < MIN_QUERY_LENGTH) return [];
  const cacheKey = `geocode/${normalized}`;
  const cached = await readCache<PlaceResult[]>(cacheKey);
  if (cached) return cached.data;

  await throttle();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(buildSearchUrl(normalized), {
      headers: { Accept: 'application/json', 'User-Agent': userAgent(), Referer: MAP_PAGE_ORIGIN },
      signal: controller.signal,
    });
  } catch {
    throw new GeocodingError(controller.signal.aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 429) throw new GeocodingError('rate_limited');
  if (!response.ok) throw new GeocodingError('http');
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new GeocodingError('invalid');
  }
  const places = mapPlaces(body);
  await writeCache(cacheKey, places);
  return places;
}
