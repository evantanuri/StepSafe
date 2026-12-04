import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache sederhana berbasis AsyncStorage untuk fallback saat API gagal.
// Waktu simpan ikut disimpan agar UI bisa menampilkan umur data.

const PREFIX = '@stepsafe/cache/';

export interface CachedValue<T> {
  data: T;
  savedAt: string;
}

export async function writeCache<T>(key: string, data: T, now: Date = new Date()): Promise<void> {
  const entry: CachedValue<T> = { data, savedAt: now.toISOString() };
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // Gagal menyimpan cache tidak boleh menggagalkan alur utama.
  }
}

export interface CachedResult<T> {
  data: T;
  fromCache: boolean;
  savedAt: string;
  /** Error asli saat jatuh ke cache, untuk ditampilkan di banner. */
  error?: unknown;
}

/**
 * Ambil data baru; jika gagal dan ada salinan tersimpan untuk kunci yang sama,
 * kembalikan salinan itu beserta waktunya. Jika tidak ada salinan, lempar error.
 */
export async function fetchWithCache<T>(key: string, fetcher: () => Promise<T>): Promise<CachedResult<T>> {
  try {
    const data = await fetcher();
    const savedAt = new Date().toISOString();
    await writeCache(key, data);
    return { data, fromCache: false, savedAt };
  } catch (error) {
    const cached = await readCache<T>(key);
    if (cached) return { data: cached.data, fromCache: true, savedAt: cached.savedAt, error };
    throw error;
  }
}

export function areaCacheKey(prefix: string, lat: number, lng: number, radius: number): string {
  return `${prefix}/${lat.toFixed(4)},${lng.toFixed(4)},${radius}`;
}

export async function readCache<T>(key: string): Promise<CachedValue<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedValue<T>;
    if (!parsed || typeof parsed.savedAt !== 'string' || !('data' in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}
