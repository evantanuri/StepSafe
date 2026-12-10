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

// Layanan integrasi Tugas 3 (milik Anggota A, berjalan di luar STB) memanggil
// CuliNear dan BerangkatPas dengan API key di sisi server. Aplikasi hanya
// memanggil layanan integrasi, jadi tidak ada key mitra di APK.
// Kosong berarti layanan integrasi belum tersedia: aplikasi memakai data contoh.
export const INTEGRATION_BASE_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_INTEGRATION_URL || '');
export const IS_INTEGRATION_DEMO = INTEGRATION_BASE_URL === '';

// Layanan integrasi menunggu tiap mitra paling lama 8 detik sebelum menjawab
// dengan status "unavailable", jadi batas di aplikasi harus lebih panjang.
export const DESTINATIONS_TIMEOUT_MS = 10_000;
export const TRIP_PLAN_TIMEOUT_MS = 12_000;
export const DESTINATIONS_PER_PAGE = 100;

// Titik awal saat izin lokasi ditolak: area seed backend di sekitar ITB Ganesha.
export const DEFAULT_CENTER = {
  latitude: -6.8915,
  longitude: 107.6107,
  label: 'Kampus ITB Ganesha',
} as const;

// Peta memakai OpenStreetMap lewat Leaflet (tanpa API key dan billing).
// Atribusi wajib ditampilkan sesuai kebijakan tile OSM. Halaman peta di WebView
// memakai origin domain kelompok agar setiap permintaan tile membawa Referer yang
// jelas; tidak ada permintaan yang dikirim ke domain itu.
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
export const MAP_PAGE_ORIGIN = 'https://stepsafe.stei.fun/';

// Pencarian lokasi memakai Nominatim (OpenStreetMap), tanpa API key.
// Kebijakan: https://operations.osmfoundation.org/policies/nominatim/
// Wajib: maksimal 1 permintaan per detik, tanpa autocomplete, identitas aplikasi pada
// header, cache hasil, dan atribusi. URL dapat diarahkan ke proksi milik tim
// (misalnya layanan integrasi) lewat EXPO_PUBLIC_GEOCODER_URL.
export const GEOCODER_BASE_URL = normalizeBaseUrl(
  process.env.EXPO_PUBLIC_GEOCODER_URL || 'https://nominatim.openstreetmap.org',
);
export const GEOCODER_TIMEOUT_MS = 8_000;
export const GEOCODER_MIN_INTERVAL_MS = 1_100;

export const DEFAULT_RADIUS_M = 500;
export const RADIUS_OPTIONS = [250, 500, 1000, 2000] as const;
export const DESTINATION_RADIUS_M = 300;

// Aturan domain backend: dua akun berbeda selain pelapor mengubah status.
export const CONSENSUS_THRESHOLD = 2;
export const REPORT_TTL_DAYS = 7;
export const DESCRIPTION_MAX_LENGTH = 500;
