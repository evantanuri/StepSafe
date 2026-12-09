import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config/env';
import type {
  ApiErrorBody,
  AreaInsightResponse,
  AreaQuery,
  AuthResponse,
  CreateReportInput,
  HealthResponse,
  LoginInput,
  RegisterInput,
  ReportListQuery,
  ReportListResponse,
  SidewalkReport,
  UserProfile,
  ValidationAction,
  WalkabilityResponse,
} from '../types/api';
import { codeFromHttpStatus, messageForCode } from './errorMessages';

// Satu pintu untuk semua panggilan ke microservice StepSafe di STB.
// Pemanggilan API kelompok mitra lewat layanan integrasi ada di IntegrationService.ts.

export class ApiError extends Error {
  /** HTTP status; 0 untuk gangguan jaringan atau timeout. */
  readonly status: number;
  /** Kode error dari backend ({ error }) atau kode internal aplikasi. */
  readonly code: string;
  /** Pesan asli server, hanya untuk debugging. */
  readonly serverMessage?: string;

  constructor(status: number, code: string, serverMessage?: string) {
    super(messageForCode(code));
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.serverMessage = serverMessage;
  }

  get isNetworkProblem(): boolean {
    return this.code === 'NETWORK_ERROR' || this.code === 'TIMEOUT';
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError(0, 'UNKNOWN_ERROR', error instanceof Error ? error.message : undefined);
}

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** false untuk endpoint publik (login, register, health). */
  auth?: boolean;
  timeoutMs?: number;
}

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Dipanggil saat token yang dikirim ditolak (401), misalnya JWT kedaluwarsa. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return `${API_BASE_URL}${path}${params.length ? `?${params.join('&')}` : ''}`;
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiErrorBody).error === 'string' &&
    typeof (value as ApiErrorBody).message === 'string'
  );
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true, timeoutMs = REQUEST_TIMEOUT_MS } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const sentToken = auth && authToken ? authToken : null;
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  let rawText: string;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const text: unknown = await response.text();
    rawText = typeof text === 'string' ? text : '';
  } catch (error) {
    if (controller.signal.aborted) throw new ApiError(0, 'TIMEOUT');
    throw new ApiError(0, 'NETWORK_ERROR', error instanceof Error ? error.message : undefined);
  } finally {
    clearTimeout(timer);
  }

  let payload: unknown = null;
  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorBody = isErrorBody(payload) ? payload : undefined;
    const code = errorBody?.error ?? codeFromHttpStatus(response.status);
    if (response.status === 401 && sentToken) unauthorizedHandler?.();
    throw new ApiError(response.status, code, errorBody?.message ?? rawText.slice(0, 200));
  }

  if (payload === null) throw new ApiError(response.status, 'INVALID_RESPONSE');
  return payload as T;
}

function areaParams(query: AreaQuery): Record<string, QueryValue> {
  return { lat: query.lat, lng: query.lng, radius: Math.round(query.radius) };
}

export const ApiService = {
  health: () => request<HealthResponse>('/health', { auth: false }),

  login: (input: LoginInput) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: input, auth: false }),

  register: (input: RegisterInput) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: input, auth: false }),

  getProfile: () => request<UserProfile>('/auth/me'),

  listReports: (query: ReportListQuery) =>
    request<ReportListResponse>('/reports', {
      query: { ...areaParams(query), status: query.status },
    }),

  getReport: (id: number) => request<SidewalkReport>(`/reports/${id}`),

  createReport: (input: CreateReportInput) =>
    request<SidewalkReport>('/reports', { method: 'POST', body: input }),

  validateReport: (id: number, action: ValidationAction) =>
    request<SidewalkReport>(`/reports/${id}/validate`, { method: 'POST', body: { action } }),

  getWalkability: (query: AreaQuery) =>
    request<WalkabilityResponse>('/walkability', { query: areaParams(query) }),

  getInsights: (query: AreaQuery) =>
    request<AreaInsightResponse>('/insights', { query: areaParams(query) }),
};

export default ApiService;
