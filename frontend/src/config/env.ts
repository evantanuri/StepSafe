// Konfigurasi runtime aplikasi StepSafe.
// EXPO_PUBLIC_* dibaca saat bundling dan ikut tertanam di APK, jadi jangan
// pernah menaruh rahasia (API key mitra, token) di variabel ini.

const PRODUCTION_API_URL = 'https://stepsafe.stei.fun/api';

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

// Wajib memakai notasi titik agar Expo dapat menyisipkan nilainya saat build.
export const API_BASE_URL = normalizeBaseUrl(
  process.env.EXPO_PUBLIC_API_URL || PRODUCTION_API_URL,
);

export const IS_PRODUCTION_API = API_BASE_URL === PRODUCTION_API_URL;

export const REQUEST_TIMEOUT_MS = 10_000;
export const PARTNER_TIMEOUT_MS = 6_000;

// Titik awal saat izin lokasi ditolak: area seed backend di sekitar ITB Ganesha.
export const DEFAULT_CENTER = {
  latitude: -6.8915,
  longitude: 107.6107,
  label: 'Kampus ITB Ganesha',
} as const;

export const DEFAULT_RADIUS_M = 500;
export const RADIUS_OPTIONS = [250, 500, 1000, 2000] as const;
export const DESTINATION_RADIUS_M = 300;

// Aturan domain backend: dua akun berbeda selain pelapor mengubah status.
export const CONSENSUS_THRESHOLD = 2;
export const REPORT_TTL_DAYS = 7;
export const DESCRIPTION_MAX_LENGTH = 500;
