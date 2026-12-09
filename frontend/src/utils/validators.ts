import { DESCRIPTION_MAX_LENGTH } from '../config/env';
import type { CreateReportInput, ReportCategory } from '../types/api';

// Aturan validasi klien mencerminkan skema zod di backend
// (auth.routes.ts dan reporting.schema.ts) dengan pesan berbahasa Indonesia.

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LoginValues {
  email: string;
  password: string;
}

export interface RegisterValues extends LoginValues {
  name: string;
  confirmPassword: string;
}

export interface ReportFormValues {
  latitude: string;
  longitude: string;
  category: ReportCategory | null;
  severity: number | null;
  isDisabilityBarrier: boolean;
  description: string;
}

function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return 'Email wajib diisi.';
  if (value.length > 150) return 'Email maksimal 150 karakter.';
  if (!EMAIL_PATTERN.test(value)) return 'Format email tidak valid.';
  return undefined;
}

export function validateLogin(values: LoginValues): FieldErrors<LoginValues> {
  const errors: FieldErrors<LoginValues> = {};
  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;
  if (!values.password) errors.password = 'Password wajib diisi.';
  return errors;
}

export function validateRegister(values: RegisterValues): FieldErrors<RegisterValues> {
  const errors: FieldErrors<RegisterValues> = {};
  const name = values.name.trim();
  if (!name) errors.name = 'Nama wajib diisi.';
  else if (name.length < 2) errors.name = 'Nama minimal 2 karakter.';
  else if (name.length > 100) errors.name = 'Nama maksimal 100 karakter.';

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  if (!values.password) errors.password = 'Password wajib diisi.';
  else if (values.password.length < 6) errors.password = 'Password minimal 6 karakter.';
  else if (values.password.length > 100) errors.password = 'Password maksimal 100 karakter.';

  if (!values.confirmPassword) errors.confirmPassword = 'Ulangi password wajib diisi.';
  else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Konfirmasi password harus sama dengan password.';
  }
  return errors;
}

/** Menerima koma atau titik desimal. Mengembalikan null jika bukan angka. */
export function parseCoordinate(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function validateReport(values: ReportFormValues): FieldErrors<ReportFormValues> {
  const errors: FieldErrors<ReportFormValues> = {};

  const lat = parseCoordinate(values.latitude);
  if (!values.latitude.trim()) errors.latitude = 'Lintang wajib diisi. Gunakan lokasi atau ketuk peta.';
  else if (lat === null) errors.latitude = 'Lintang harus berupa angka, contoh -6.8915.';
  else if (lat < -90 || lat > 90) errors.latitude = 'Lintang harus antara -90 dan 90.';

  const lng = parseCoordinate(values.longitude);
  if (!values.longitude.trim()) errors.longitude = 'Bujur wajib diisi. Gunakan lokasi atau ketuk peta.';
  else if (lng === null) errors.longitude = 'Bujur harus berupa angka, contoh 107.6107.';
  else if (lng < -180 || lng > 180) errors.longitude = 'Bujur harus antara -180 dan 180.';

  if (!values.category) errors.category = 'Pilih kategori kondisi trotoar.';

  if (values.severity === null) errors.severity = 'Pilih tingkat keparahan 1 sampai 5.';
  else if (!Number.isInteger(values.severity) || values.severity < 1 || values.severity > 5) {
    errors.severity = 'Tingkat keparahan harus 1 sampai 5.';
  }

  if (values.description.trim().length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `Deskripsi maksimal ${DESCRIPTION_MAX_LENGTH} karakter.`;
  }
  return errors;
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

/** Panggil hanya setelah validateReport lolos. */
export function toCreateReportPayload(values: ReportFormValues): CreateReportInput {
  const lat = parseCoordinate(values.latitude);
  const lng = parseCoordinate(values.longitude);
  if (lat === null || lng === null || !values.category || values.severity === null) {
    throw new Error('Form laporan belum valid.');
  }
  const description = values.description.trim();
  return {
    lat,
    lng,
    category: values.category,
    severity: values.severity,
    is_disability_barrier: values.isDisabilityBarrier,
    ...(description ? { description } : {}),
  };
}

export function isValidRadius(radius: number): boolean {
  return Number.isInteger(radius) && radius >= 50 && radius <= 5000;
}
