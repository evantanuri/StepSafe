import type { Destination } from '../src/types/integration';
import {
  EMPTY_FILTER,
  activeFilterCount,
  clockFromIso,
  defaultArrivalTime,
  facilityLabel,
  filterDestinations,
  normalizeArrivalTime,
  tripDate,
  validateArrivalTime,
} from '../src/utils/destinations';

const CENTER = { latitude: -6.8915, longitude: 107.6107 };

function place(id: string, name: string, latitude: number, facilities: string[], category = 'Sunda'): Destination {
  return {
    id,
    name,
    category,
    address: '',
    latitude,
    longitude: 107.6107,
    openHours: null,
    accessibilityFacilities: facilities,
    generalFacilities: [],
    description: '',
  };
}

// Sekitar 0,22 km, 1,1 km, dan 4,4 km ke selatan dari titik area.
const NEAR = place('a', 'Warung Dekat', -6.8935, ['ramp', 'akses_kursi_roda']);
const MID = place('b', 'Kedai Kopi', -6.9015, ['ramp'], 'Kafe');
const FAR = place('c', 'Soto Jauh', -6.9315, []);
const ALL = [FAR, MID, NEAR];

describe('filterDestinations', () => {
  it('mengurutkan dari yang terdekat', () => {
    expect(filterDestinations(ALL, CENTER, EMPTY_FILTER, '').map((r) => r.destination.id)).toEqual(['a', 'b', 'c']);
  });

  it('mencari berdasarkan nama atau kategori tanpa peduli huruf besar', () => {
    expect(filterDestinations(ALL, CENTER, EMPTY_FILTER, 'SOTO').map((r) => r.destination.id)).toEqual(['c']);
    expect(filterDestinations(ALL, CENTER, EMPTY_FILTER, 'kafe').map((r) => r.destination.id)).toEqual(['b']);
  });

  it('fasilitas memakai syarat DAN: semua fasilitas terpilih harus ada', () => {
    const filter = { facilities: ['ramp', 'akses_kursi_roda'], maxDistanceM: null };
    expect(filterDestinations(ALL, CENTER, filter, '').map((r) => r.destination.id)).toEqual(['a']);
  });

  it('membatasi jarak maksimal', () => {
    const filter = { facilities: [], maxDistanceM: 3000 };
    expect(filterDestinations(ALL, CENTER, filter, '').map((r) => r.destination.id)).toEqual(['a', 'b']);
  });

  it('menghitung filter aktif untuk badge tombol filter', () => {
    expect(activeFilterCount(EMPTY_FILTER)).toBe(0);
    expect(activeFilterCount({ facilities: ['ramp'], maxDistanceM: 3000 })).toBe(2);
  });
});

describe('jam tiba dan tanggal perjalanan', () => {
  it('jam tiba bawaan satu jam lagi, dibulatkan ke atas per 30 menit', () => {
    expect(defaultArrivalTime(new Date(2026, 11, 10, 10, 12))).toBe('11:30');
    expect(defaultArrivalTime(new Date(2026, 11, 10, 10, 30))).toBe('11:30');
    expect(defaultArrivalTime(new Date(2026, 11, 10, 23, 40))).toBe('01:00');
  });

  it('menerima 08:30 atau 08.30 dan menolak format lain', () => {
    expect(normalizeArrivalTime('08.30')).toBe('08:30');
    expect(normalizeArrivalTime(' 17:05 ')).toBe('17:05');
    expect(normalizeArrivalTime('24:00')).toBeNull();
    expect(validateArrivalTime('')).toBe('Jam tiba wajib diisi.');
    expect(validateArrivalTime('8:30')).toBe('Gunakan format 24 jam, misalnya 08:30.');
    expect(validateArrivalTime('08:30')).toBeUndefined();
  });

  it('memakai tanggal lokal, dan besok jika jam tiba hari ini sudah lewat', () => {
    const now = new Date(2026, 11, 10, 14, 0);
    expect(tripDate('15:00', now)).toBe('2026-12-10');
    expect(tripDate('09:00', now)).toBe('2026-12-11');
    expect(tripDate('09:00', new Date(2026, 11, 31, 20, 0))).toBe('2027-01-01');
  });

  it('membaca jam dari string ISO WIB', () => {
    expect(clockFromIso('2026-12-10T07:45:00+07:00')).toBe('07.45');
    expect(clockFromIso('bukan tanggal')).toBeNull();
  });
});

it('kode fasilitas yang belum dikenal tetap terbaca', () => {
  expect(facilityLabel('akses_kursi_roda')).toBe('Akses kursi roda');
  expect(facilityLabel('jalur_pemandu')).toBe('Jalur pemandu');
});
