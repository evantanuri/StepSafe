import {
  ApiError,
  ApiService,
  buildUrl,
  setAuthToken,
  setUnauthorizedHandler,
} from '../src/services/ApiService';

// Simulasi respons server tanpa jaringan sungguhan.
function mockResponse(status: number, body: unknown) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(text),
  } as Response);
}

const fetchMock = jest.fn();
global.fetch = fetchMock as unknown as typeof fetch;

const REPORT = {
  id: 7,
  reporter_id: 2,
  lat: -6.8915,
  lng: 107.6107,
  category: 'no_ramp',
  severity: 4,
  is_disability_barrier: true,
  description: null,
  status: 'pending',
  confirm_count: 0,
  reject_count: 0,
  resolve_count: 0,
  created_at: '2026-12-04T01:00:00.000Z',
  expires_at: '2026-12-11T01:00:00.000Z',
};

beforeEach(() => {
  fetchMock.mockReset();
  setAuthToken(null);
  setUnauthorizedHandler(null);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('buildUrl', () => {
  it('memakai base URL produksi dan melewati parameter kosong', () => {
    expect(buildUrl('/reports', { lat: -6.9, lng: 107.6, radius: 500, status: undefined })).toBe(
      'https://stepsafe.stei.fun/api/reports?lat=-6.9&lng=107.6&radius=500',
    );
  });
});

describe('ApiService', () => {
  it('login mengirim body JSON tanpa header Authorization', async () => {
    fetchMock.mockReturnValueOnce(
      mockResponse(200, { token: 'jwt-1', user: { id: 1, name: 'Demo', email: 'demo@stepsafe.test' } }),
    );
    setAuthToken('token-lama');

    const result = await ApiService.login({ email: 'demo@stepsafe.test', password: 'demo123' });

    expect(result.token).toBe('jwt-1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://stepsafe.stei.fun/api/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ email: 'demo@stepsafe.test', password: 'demo123' });
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('endpoint terlindungi mengirim Bearer JWT', async () => {
    fetchMock.mockReturnValueOnce(mockResponse(200, { count: 1, reports: [REPORT] }));
    setAuthToken('jwt-abc');

    const result = await ApiService.listReports({ lat: -6.8915, lng: 107.6107, radius: 500, status: 'verified' });

    expect(result.count).toBe(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://stepsafe.stei.fun/api/reports?lat=-6.8915&lng=107.6107&radius=500&status=verified');
    expect(init.headers.Authorization).toBe('Bearer jwt-abc');
  });

  it('validateReport mengirim aksi ke endpoint yang benar', async () => {
    fetchMock.mockReturnValueOnce(mockResponse(200, { ...REPORT, confirm_count: 1 }));
    setAuthToken('jwt-abc');

    const updated = await ApiService.validateReport(7, 'confirm');

    expect(updated.confirm_count).toBe(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://stepsafe.stei.fun/api/reports/7/validate');
    expect(JSON.parse(init.body)).toEqual({ action: 'confirm' });
  });

  it('memetakan kode error backend ke pesan Indonesia', async () => {
    fetchMock.mockReturnValueOnce(
      mockResponse(409, { error: 'ALREADY_VALIDATED', message: 'Anda sudah pernah memvalidasi laporan ini.' }),
    );
    setAuthToken('jwt-abc');

    const error = await ApiService.validateReport(7, 'confirm').catch((caught) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'ALREADY_VALIDATED' });
    expect(error.message).toBe('Kamu sudah pernah memvalidasi laporan ini.');
  });

  it('tidak menampilkan pesan zod berbahasa Inggris dari server', async () => {
    fetchMock.mockReturnValueOnce(
      mockResponse(400, { error: 'VALIDATION_ERROR', message: 'severity: Number must be less than or equal to 5' }),
    );
    setAuthToken('jwt-abc');

    const error = await ApiService.createReport({
      lat: 0,
      lng: 0,
      category: 'no_ramp',
      severity: 9,
      is_disability_barrier: false,
    }).catch((caught) => caught);

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Data yang dikirim belum valid. Periksa kembali isianmu.');
    expect(error.serverMessage).toMatch(/severity/);
  });

  it('memanggil handler sesi berakhir saat JWT ditolak (401)', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    setAuthToken('jwt-kedaluwarsa');
    fetchMock.mockReturnValueOnce(
      mockResponse(401, { error: 'UNAUTHORIZED', message: 'Token Bearer JWT tidak ada atau tidak valid.' }),
    );

    await expect(ApiService.getProfile()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('salah password saat login tidak dianggap sesi berakhir', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockReturnValueOnce(
      mockResponse(401, { error: 'INVALID_CREDENTIALS', message: 'Email atau password salah.' }),
    );

    await expect(ApiService.login({ email: 'a@b.co', password: 'salah' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Email atau password salah.',
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('menangani rate limit Nginx (429)', async () => {
    fetchMock.mockReturnValueOnce(
      mockResponse(429, { error: 'TOO_MANY_REQUESTS', message: 'Batas permintaan terlampaui.' }),
    );
    await expect(ApiService.health()).rejects.toMatchObject({
      status: 429,
      message: 'Terlalu banyak permintaan. Tunggu beberapa detik, lalu coba lagi.',
    });
  });

  it('menangani halaman error non-JSON dari Cloudflare (530, tunnel mati)', async () => {
    fetchMock.mockReturnValueOnce(mockResponse(530, 'error code: 1033'));
    await expect(ApiService.health()).rejects.toMatchObject({
      status: 530,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Server StepSafe sedang tidak dapat dijangkau. Coba lagi nanti.',
    });
  });

  it('menangani jaringan putus tanpa crash', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    const error = await ApiService.health().catch((caught) => caught);
    expect(error).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
    expect(error.isNetworkProblem).toBe(true);
  });

  it('membatalkan permintaan yang melewati batas waktu 10 detik', async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) => {
          init.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );

    const pending = ApiService.health();
    jest.advanceTimersByTime(10_000);

    await expect(pending).rejects.toMatchObject({ code: 'TIMEOUT', message: 'Server terlalu lama merespons. Coba lagi.' });
  });

  it('menolak respons sukses yang bukan JSON', async () => {
    fetchMock.mockReturnValueOnce(mockResponse(200, '<html>bukan json</html>'));
    await expect(ApiService.health()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});
