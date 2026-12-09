/**
 * Uji integrasi ke backend StepSafe sungguhan (bukan mock).
 * Dijalankan dengan jest.live.config.js (Node murni, fetch asli), bukan
 * preset jest-expo yang mengganti fetch dengan stub.
 *
 * Tidak ikut `npm test`. Jalankan dengan:
 *   EXPO_PUBLIC_API_URL=http://localhost:8088/api npm run test:live
 *
 * Test ini MENULIS data (laporan dan validasi) memakai akun demo seed.
 * Untuk server produksi, tulis data hanya jika STEPSAFE_LIVE_ALLOW_PROD_WRITE=1.
 */
import { API_BASE_URL, IS_PRODUCTION_API } from '../../src/config/env';
import { ApiError, ApiService, setAuthToken } from '../../src/services/ApiService';
import type { SidewalkReport } from '../../src/types/api';

const LIVE = process.env.STEPSAFE_LIVE === '1';
const ALLOW_WRITE = !IS_PRODUCTION_API || process.env.STEPSAFE_LIVE_ALLOW_PROD_WRITE === '1';
const describeLive = LIVE ? describe : describe.skip;
const describeWrite = LIVE && ALLOW_WRITE ? describe : describe.skip;

jest.setTimeout(30_000);

const DEMO = { email: 'demo@stepsafe.test', password: 'demo123' };
const EVAN = { email: 'evan@stepsafe.test', password: 'evan123' };
const SATRIA = { email: 'satria@stepsafe.test', password: 'satria123' };

async function tokenFor(account: { email: string; password: string }): Promise<string> {
  setAuthToken(null);
  const result = await ApiService.login(account);
  return result.token;
}

async function expectApiError(promise: Promise<unknown>, code: string, status: number) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ code, status });
}

describeLive(`StepSafe API live (${API_BASE_URL})`, () => {
  afterAll(() => setAuthToken(null));

  it('GET /health: layanan dan database aktif', async () => {
    const health = await ApiService.health();
    expect(health).toMatchObject({ status: 'ok', database: 'connected' });
  });

  it('POST /auth/login dan GET /auth/me memakai akun demo', async () => {
    setAuthToken(await tokenFor(DEMO));
    const profile = await ApiService.getProfile();
    expect(profile.email).toBe(DEMO.email);
    expect(typeof profile.reputation_score).toBe('number');
  });

  it('password salah ditolak dengan INVALID_CREDENTIALS', async () => {
    setAuthToken(null);
    await expectApiError(
      ApiService.login({ email: DEMO.email, password: 'salah-sekali' }),
      'INVALID_CREDENTIALS',
      401,
    );
  });

  it('endpoint terlindungi menolak permintaan tanpa token', async () => {
    setAuthToken(null);
    await expectApiError(ApiService.getProfile(), 'UNAUTHORIZED', 401);
  });

  it('GET /walkability dan /insights mengembalikan bentuk data sesuai kontrak', async () => {
    setAuthToken(await tokenFor(DEMO));
    const query = { lat: -6.8915, lng: 107.6107, radius: 500 };
    const [walkability, insight] = await Promise.all([
      ApiService.getWalkability(query),
      ApiService.getInsights(query),
    ]);
    expect(walkability.score).toBeGreaterThanOrEqual(0);
    expect(walkability.score).toBeLessThanOrEqual(100);
    expect(walkability.environment).toHaveProperty('is_fallback');
    expect(Array.isArray(insight.dominant_issues)).toBe(true);
  });
});

describeWrite('Alur laporan dan validasi silang (menulis data)', () => {
  // Titik acak kecil agar laporan uji tidak bercampur dengan data lain.
  const point = {
    lat: Number((-6.9 - Math.random() * 0.01).toFixed(6)),
    lng: Number((107.62 + Math.random() * 0.01).toFixed(6)),
  };
  let demoToken = '';
  let evanToken = '';
  let satriaToken = '';
  let report: SidewalkReport;

  beforeAll(async () => {
    demoToken = await tokenFor(DEMO);
    evanToken = await tokenFor(EVAN);
    satriaToken = await tokenFor(SATRIA);
  });

  afterAll(() => setAuthToken(null));

  it('payload tidak valid ditolak dengan VALIDATION_ERROR', async () => {
    setAuthToken(demoToken);
    await expectApiError(
      ApiService.createReport({
        lat: point.lat,
        lng: point.lng,
        category: 'broken_surface',
        severity: 9,
        is_disability_barrier: false,
      }),
      'VALIDATION_ERROR',
      400,
    );
  });

  it('POST /reports membuat laporan berstatus pending', async () => {
    setAuthToken(demoToken);
    report = await ApiService.createReport({
      lat: point.lat,
      lng: point.lng,
      category: 'broken_surface',
      severity: 3,
      is_disability_barrier: true,
      description: 'Laporan uji integrasi otomatis.',
    });
    expect(report).toMatchObject({ status: 'pending', confirm_count: 0, category: 'broken_surface' });
  });

  it('pelapor tidak dapat memvalidasi laporannya sendiri', async () => {
    setAuthToken(demoToken);
    await expectApiError(ApiService.validateReport(report.id, 'confirm'), 'SELF_VALIDATION_FORBIDDEN', 400);
  });

  it('konfirmasi pertama belum mengubah status', async () => {
    setAuthToken(evanToken);
    const updated = await ApiService.validateReport(report.id, 'confirm');
    expect(updated).toMatchObject({ status: 'pending', confirm_count: 1 });
  });

  it('akun yang sama tidak dapat memvalidasi dua kali', async () => {
    setAuthToken(evanToken);
    await expectApiError(ApiService.validateReport(report.id, 'confirm'), 'ALREADY_VALIDATED', 409);
  });

  it('konfirmasi kedua dari akun berbeda membuat laporan terverifikasi', async () => {
    setAuthToken(satriaToken);
    const updated = await ApiService.validateReport(report.id, 'confirm');
    expect(updated).toMatchObject({ status: 'verified', confirm_count: 2 });
  });

  it('laporan terverifikasi ikut dihitung di /walkability, /insights, dan /reports', async () => {
    setAuthToken(demoToken);
    const query = { lat: point.lat, lng: point.lng, radius: 50 };
    const [walkability, insight, verified] = await Promise.all([
      ApiService.getWalkability(query),
      ApiService.getInsights(query),
      ApiService.listReports({ ...query, status: 'verified' }),
    ]);
    expect(walkability.verified_report_count).toBeGreaterThanOrEqual(1);
    expect(walkability.disability_barrier_count).toBeGreaterThanOrEqual(1);
    expect(insight.dominant_issues.map((issue) => issue.category)).toContain('broken_surface');
    expect(verified.reports.map((item) => item.id)).toContain(report.id);
  });
});
