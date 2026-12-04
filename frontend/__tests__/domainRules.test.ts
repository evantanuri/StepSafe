import type { EnvironmentalConditions, ReportStatus } from '../src/types/api';
import { formatDateTime, formatDistance, formatNumber, formatRadius, formatTimeAgo } from '../src/utils/format';
import { distanceMeters, walkingDirectionsUrl } from '../src/utils/geo';
import { getConsensusProgress, getValidationAvailability, isActiveReport } from '../src/utils/reportRules';
import { classifyScore, summarizeEnvironment, summarizeScore } from '../src/utils/walkability';

describe('getValidationAvailability', () => {
  const report = (status: ReportStatus) => ({ status, reporter_id: 1 });

  it('pelapor tidak bisa memvalidasi laporannya sendiri', () => {
    const result = getValidationAvailability(report('pending'), 1, false);
    expect(result.actions).toEqual([]);
    expect(result.reason).toMatch(/laporanmu/);
  });

  it('akun yang sudah memvalidasi tidak mendapat tombol lagi', () => {
    const result = getValidationAvailability(report('pending'), 2, true);
    expect(result.actions).toEqual([]);
    expect(result.reason).toMatch(/satu kali/);
  });

  it('laporan pending dapat dikonfirmasi, ditolak, atau dinyatakan teratasi', () => {
    expect(getValidationAvailability(report('pending'), 2, false).actions).toEqual([
      'confirm',
      'reject',
      'resolve',
    ]);
  });

  it('laporan verified hanya dapat dinyatakan teratasi', () => {
    expect(getValidationAvailability(report('verified'), 2, false).actions).toEqual(['resolve']);
  });

  it.each(['rejected', 'resolved', 'expired'] as const)(
    'laporan %s tidak menampilkan tombol agar kesempatan validasi tidak terbuang',
    (status) => {
      const result = getValidationAvailability(report(status), 2, false);
      expect(result.actions).toEqual([]);
      expect(result.reason).not.toBeNull();
    },
  );
});

describe('getConsensusProgress dan isActiveReport', () => {
  it('menghitung progres terhadap ambang 2 akun', () => {
    const progress = getConsensusProgress({ confirm_count: 1, reject_count: 0, resolve_count: 2 });
    expect(progress).toEqual([
      { action: 'confirm', count: 1, threshold: 2 },
      { action: 'reject', count: 0, threshold: 2 },
      { action: 'resolve', count: 2, threshold: 2 },
    ]);
  });

  it('hanya pending dan verified yang dianggap aktif', () => {
    expect(isActiveReport({ status: 'pending' })).toBe(true);
    expect(isActiveReport({ status: 'verified' })).toBe(true);
    expect(isActiveReport({ status: 'expired' })).toBe(false);
    expect(isActiveReport({ status: 'resolved' })).toBe(false);
  });
});

describe('summarizeScore', () => {
  it('menampilkan "Data belum cukup" saat tidak ada laporan terverifikasi walau backend memberi 100', () => {
    const summary = summarizeScore(100, 0, 'Sangat Layak');
    expect(summary.hasEnoughData).toBe(false);
    expect(summary.headline).toBe('Data belum cukup');
    expect(summary.scoreText).toBe('-');
  });

  it('menampilkan skor dan label saat ada laporan terverifikasi', () => {
    const summary = summarizeScore(56, 2, 'Cukup');
    expect(summary).toMatchObject({ hasEnoughData: true, scoreText: '56', headline: 'Cukup' });
    expect(summary.detail).toMatch(/2 laporan terverifikasi/);
  });

  it('memakai klasifikasi backend jika label tidak dikirim (endpoint /insights)', () => {
    expect(summarizeScore(85, 1).headline).toBe('Sangat Layak');
  });

  it.each([
    [80, 'Sangat Layak'],
    [60, 'Layak'],
    [40, 'Cukup'],
    [20, 'Kurang Layak'],
    [19, 'Tidak Layak'],
  ])('classifyScore(%i) = %s', (score, label) => {
    expect(classifyScore(score)).toBe(label);
  });
});

describe('summarizeEnvironment', () => {
  const env: EnvironmentalConditions = {
    temperature_c: 23.7,
    rain_mm: 0,
    european_aqi: 74,
    pm2_5: 78.9,
    source: 'open-meteo',
    is_fallback: false,
  };

  it('menerjemahkan data Open-Meteo ke teks Indonesia', () => {
    const summary = summarizeEnvironment(env);
    expect(summary.available).toBe(true);
    expect(summary.items).toEqual([
      { label: 'Suhu', value: '23,7°C' },
      { label: 'Hujan', value: 'Tidak hujan' },
      { label: 'Kualitas udara', value: 'AQI 74 (Buruk)' },
      { label: 'PM2.5', value: '78,9 µg/m³' },
    ]);
  });

  it('menandai data tidak tersedia saat backend memakai fallback', () => {
    const summary = summarizeEnvironment({
      ...env,
      temperature_c: null,
      rain_mm: null,
      european_aqi: null,
      pm2_5: null,
      is_fallback: true,
    });
    expect(summary.available).toBe(false);
    expect(summary.note).toMatch(/tidak tersedia/);
  });
});

describe('format dan geo', () => {
  it('memformat angka, jarak, dan radius ala Indonesia', () => {
    expect(formatNumber(23.75, 1)).toBe('23,8');
    expect(formatDistance(350.4)).toBe('350 m');
    expect(formatDistance(1234)).toBe('1,2 km');
    expect(formatRadius(500)).toBe('500 m');
    expect(formatRadius(2000)).toBe('2 km');
  });

  it('memformat tanggal tanpa bergantung locale perangkat', () => {
    const local = new Date(2026, 11, 4, 9, 5);
    expect(formatDateTime(local.toISOString())).toBe('4 Des 2026, 09.05');
    expect(formatDateTime('bukan tanggal')).toBe('-');
  });

  it('menghitung waktu relatif', () => {
    const now = new Date('2026-12-04T12:00:00Z');
    expect(formatTimeAgo('2026-12-04T11:59:30Z', now)).toBe('baru saja');
    expect(formatTimeAgo('2026-12-04T11:30:00Z', now)).toBe('30 menit lalu');
    expect(formatTimeAgo('2026-12-02T12:00:00Z', now)).toBe('2 hari lalu');
  });

  it('jarak Haversine sama dengan backend (sekitar 111 km per derajat lintang)', () => {
    const d = distanceMeters({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    expect(d).toBeGreaterThan(111_000);
    expect(d).toBeLessThan(111_400);
  });

  it('membuat tautan rute jalan kaki Google Maps', () => {
    expect(walkingDirectionsUrl({ latitude: -6.89, longitude: 107.61 })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-6.89,107.61&travelmode=walking',
    );
  });
});
