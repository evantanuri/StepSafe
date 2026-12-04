import {
  hasErrors,
  isValidRadius,
  parseCoordinate,
  toCreateReportPayload,
  validateLogin,
  validateRegister,
  validateReport,
  type ReportFormValues,
} from '../src/utils/validators';

const VALID_REPORT: ReportFormValues = {
  latitude: '-6.8915',
  longitude: '107.6107',
  category: 'no_ramp',
  severity: 4,
  isDisabilityBarrier: true,
  description: 'Tidak ada ramp di depan gerbang.',
};

describe('validateLogin', () => {
  it('menolak email dan password kosong', () => {
    const errors = validateLogin({ email: '', password: '' });
    expect(errors.email).toBe('Email wajib diisi.');
    expect(errors.password).toBe('Password wajib diisi.');
  });

  it('menolak format email tidak valid', () => {
    expect(validateLogin({ email: 'demo@', password: 'x' }).email).toBe('Format email tidak valid.');
  });

  it('menerima akun demo', () => {
    expect(hasErrors(validateLogin({ email: 'demo@stepsafe.test', password: 'demo123' }))).toBe(false);
  });
});

describe('validateRegister (mengikuti skema backend)', () => {
  const valid = { name: 'Satria', email: 'uji@stepsafe.test', password: 'rahasia', confirmPassword: 'rahasia' };

  it('menerima data valid', () => {
    expect(hasErrors(validateRegister(valid))).toBe(false);
  });

  it('nama minimal 2 karakter setelah dirapikan', () => {
    expect(validateRegister({ ...valid, name: ' a ' }).name).toBe('Nama minimal 2 karakter.');
  });

  it('password minimal 6 dan maksimal 100 karakter', () => {
    expect(validateRegister({ ...valid, password: '12345', confirmPassword: '12345' }).password).toBe(
      'Password minimal 6 karakter.',
    );
    const long = 'x'.repeat(101);
    expect(validateRegister({ ...valid, password: long, confirmPassword: long }).password).toBe(
      'Password maksimal 100 karakter.',
    );
  });

  it('konfirmasi password harus sama', () => {
    expect(validateRegister({ ...valid, confirmPassword: 'berbeda' }).confirmPassword).toBe(
      'Konfirmasi password harus sama dengan password.',
    );
  });

  it('email maksimal 150 karakter', () => {
    const email = `${'a'.repeat(145)}@x.com`;
    expect(validateRegister({ ...valid, email }).email).toBe('Email maksimal 150 karakter.');
  });
});

describe('parseCoordinate', () => {
  it.each([
    ['-6.8915', -6.8915],
    ['107,6107', 107.6107],
    [' 12 ', 12],
  ])('mengurai %s', (input, expected) => {
    expect(parseCoordinate(input)).toBeCloseTo(expected);
  });

  it.each(['', 'abc', '1.2.3', '--5'])('menolak %p', (input) => {
    expect(parseCoordinate(input)).toBeNull();
  });
});

describe('validateReport (mengikuti reporting.schema.ts)', () => {
  it('menerima laporan valid', () => {
    expect(hasErrors(validateReport(VALID_REPORT))).toBe(false);
  });

  it('mewajibkan kategori, keparahan, dan koordinat', () => {
    const errors = validateReport({
      ...VALID_REPORT,
      latitude: '',
      longitude: '',
      category: null,
      severity: null,
    });
    expect(errors.latitude).toMatch(/wajib/);
    expect(errors.longitude).toMatch(/wajib/);
    expect(errors.category).toBe('Pilih kategori kondisi trotoar.');
    expect(errors.severity).toBe('Pilih tingkat keparahan 1 sampai 5.');
  });

  it('menolak koordinat di luar rentang', () => {
    const errors = validateReport({ ...VALID_REPORT, latitude: '91', longitude: '-181' });
    expect(errors.latitude).toBe('Lintang harus antara -90 dan 90.');
    expect(errors.longitude).toBe('Bujur harus antara -180 dan 180.');
  });

  it('menolak keparahan di luar 1 sampai 5', () => {
    expect(validateReport({ ...VALID_REPORT, severity: 6 }).severity).toBe(
      'Tingkat keparahan harus 1 sampai 5.',
    );
  });

  it('membatasi deskripsi 500 karakter', () => {
    expect(validateReport({ ...VALID_REPORT, description: 'a'.repeat(501) }).description).toBe(
      'Deskripsi maksimal 500 karakter.',
    );
    expect(hasErrors(validateReport({ ...VALID_REPORT, description: 'a'.repeat(500) }))).toBe(false);
  });
});

describe('toCreateReportPayload', () => {
  it('membentuk payload sesuai kontrak POST /reports', () => {
    expect(toCreateReportPayload(VALID_REPORT)).toEqual({
      lat: -6.8915,
      lng: 107.6107,
      category: 'no_ramp',
      severity: 4,
      is_disability_barrier: true,
      description: 'Tidak ada ramp di depan gerbang.',
    });
  });

  it('menghilangkan deskripsi kosong', () => {
    expect(toCreateReportPayload({ ...VALID_REPORT, description: '   ' })).not.toHaveProperty(
      'description',
    );
  });
});

describe('isValidRadius', () => {
  it('mengikuti batas backend 50 sampai 5000 meter', () => {
    expect(isValidRadius(50)).toBe(true);
    expect(isValidRadius(5000)).toBe(true);
    expect(isValidRadius(49)).toBe(false);
    expect(isValidRadius(5001)).toBe(false);
    expect(isValidRadius(100.5)).toBe(false);
  });
});
