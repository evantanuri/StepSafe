import type { Destination, TravelMode } from '../types/integration';
import { distanceMeters, type Coordinates } from './geo';

// Label fasilitas CuliNear (fasilitas_khusus dan fasilitas_umum) untuk UI.
const FACILITY_LABELS: Record<string, string> = {
  ramp: 'Ramp',
  akses_kursi_roda: 'Akses kursi roda',
  toilet_luas: 'Toilet luas',
  lift: 'Lift',
  kursi_bersandaran: 'Kursi bersandaran',
  meja_rendah: 'Meja rendah',
  pegangan_tangan: 'Pegangan tangan',
  kursi_bayi: 'Kursi bayi',
  ruang_menyusui: 'Ruang menyusui',
  area_bermain: 'Area bermain',
  musala: 'Musala',
  parkir: 'Parkir',
  toilet: 'Toilet',
  wifi: 'Wi-Fi',
  ac: 'AC',
  outdoor: 'Area luar',
};

/** Kode yang belum dikenal tetap ditampilkan dalam bentuk yang terbaca. */
export function facilityLabel(code: string): string {
  const known = FACILITY_LABELS[code];
  if (known) return known;
  const words = code.replace(/_/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Fasilitas yang bisa dipakai sebagai filter (fokus mobilitas). */
export const FILTER_FACILITIES = ['ramp', 'akses_kursi_roda', 'toilet_luas', 'kursi_bersandaran'] as const;
export const FILTER_DISTANCES_M = [1000, 3000, 5000] as const;

export interface DestinationFilter {
  facilities: string[];
  /** null berarti tanpa batas jarak. */
  maxDistanceM: number | null;
}

export const EMPTY_FILTER: DestinationFilter = { facilities: [], maxDistanceM: null };

export function activeFilterCount(filter: DestinationFilter): number {
  return filter.facilities.length + (filter.maxDistanceM === null ? 0 : 1);
}

export interface DestinationWithDistance {
  destination: Destination;
  /** Jarak garis lurus dari titik area, dihitung di perangkat. */
  distanceM: number;
}

/**
 * Saring dan urutkan di perangkat. Daftar diambil sekali dari layanan
 * integrasi; mengetik di kolom cari atau mengubah filter tidak memanggil API.
 */
export function filterDestinations(
  destinations: Destination[],
  center: Coordinates,
  filter: DestinationFilter,
  query: string,
): DestinationWithDistance[] {
  const needle = query.trim().toLowerCase();
  return destinations
    .map((destination) => ({
      destination,
      distanceM: distanceMeters(center, {
        latitude: destination.latitude,
        longitude: destination.longitude,
      }),
    }))
    .filter(({ destination, distanceM }) => {
      if (needle) {
        const haystack = `${destination.name} ${destination.category}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      if (!filter.facilities.every((code) => destination.accessibilityFacilities.includes(code))) {
        return false;
      }
      if (filter.maxDistanceM !== null && distanceM > filter.maxDistanceM) return false;
      return true;
    })
    .sort((a, b) => a.distanceM - b.distanceM);
}

/** "10:00-21:00" dari layanan integrasi menjadi "10.00-21.00". */
export function formatOpenHours(raw: string | null): string | null {
  if (!raw) return null;
  return raw.replace(/:/g, '.');
}

export const TRAVEL_MODE_LABELS: Record<TravelMode, string> = {
  walk: 'Jalan kaki',
  motorcycle: 'Motor',
  car: 'Mobil',
};

const pad = (value: number) => String(value).padStart(2, '0');

/** Tanggal lokal perangkat (WIB di Bandung), bukan UTC. */
export function localDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Jam tiba bawaan: satu jam dari sekarang, dibulatkan ke atas ke kelipatan
 * 30 menit agar permintaan yang mirip memakai cache layanan integrasi.
 */
export function defaultArrivalTime(now: Date): string {
  const target = new Date(now.getTime() + 60 * 60_000);
  const minutes = target.getHours() * 60 + target.getMinutes();
  const rounded = (Math.ceil(minutes / 30) * 30) % (24 * 60);
  return `${pad(Math.floor(rounded / 60))}:${pad(rounded % 60)}`;
}

const TIME_PATTERN = /^([01]\d|2[0-3])[:.]([0-5]\d)$/;

/** Terima "08:30" atau "08.30"; kembalikan "08:30", atau null jika tidak valid. */
export function normalizeArrivalTime(value: string): string | null {
  const match = TIME_PATTERN.exec(value.trim());
  return match ? `${match[1]}:${match[2]}` : null;
}

export function validateArrivalTime(value: string): string | undefined {
  if (!value.trim()) return 'Jam tiba wajib diisi.';
  if (!normalizeArrivalTime(value)) return 'Gunakan format 24 jam, misalnya 08:30.';
  return undefined;
}

/**
 * Tanggal perjalanan: hari ini, atau besok jika jam tiba hari ini sudah lewat.
 * Selalu dikirim eksplisit karena bawaan layanan integrasi memakai tanggal UTC.
 */
export function tripDate(arrivalTime: string, now: Date): string {
  const [hours, minutes] = arrivalTime.split(':').map(Number);
  const arrival = new Date(now);
  arrival.setHours(hours, minutes, 0, 0);
  if (arrival.getTime() <= now.getTime()) arrival.setDate(arrival.getDate() + 1);
  return localDateString(arrival);
}

/**
 * Ambil "HH.mm" langsung dari string ISO WIB ("2026-12-10T11:32:00+07:00").
 * Tidak lewat new Date agar zona waktu perangkat tidak menggeser jamnya.
 */
export function clockFromIso(iso: string): string | null {
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  return match ? `${match[1]}.${match[2]}` : null;
}
