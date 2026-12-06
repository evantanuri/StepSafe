// Tipe data mengikuti kontrak resmi backend/openapi.yaml.
// Jangan menambah field yang tidak ada di kontrak.

export const REPORT_CATEGORIES = [
  'broken_surface',
  'blocked_path',
  'no_ramp',
  'no_tactile_paving',
  'poor_lighting',
  'flooding',
  'good_condition',
] as const;

export const REPORT_STATUSES = ['pending', 'verified', 'rejected', 'resolved', 'expired'] as const;

export const VALIDATION_ACTIONS = ['confirm', 'reject', 'resolve'] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export type ValidationAction = (typeof VALIDATION_ACTIONS)[number];

export interface ApiErrorBody {
  error: string;
  message: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  database: string;
  timestamp: string;
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  reputation_score: number;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
}

export interface SidewalkReport {
  id: number;
  reporter_id: number;
  lat: number;
  lng: number;
  category: ReportCategory;
  severity: number;
  is_disability_barrier: boolean;
  description: string | null;
  status: ReportStatus;
  confirm_count: number;
  reject_count: number;
  resolve_count: number;
  created_at: string;
  expires_at: string;
}

export interface ReportListResponse {
  count: number;
  reports: SidewalkReport[];
}

export interface CreateReportInput {
  lat: number;
  lng: number;
  category: ReportCategory;
  severity: number;
  is_disability_barrier: boolean;
  description?: string;
}

export interface AreaQuery {
  lat: number;
  lng: number;
  radius: number;
}

export interface ReportListQuery extends AreaQuery {
  status?: ReportStatus;
}

export interface EnvironmentalConditions {
  temperature_c: number | null;
  rain_mm: number | null;
  european_aqi: number | null;
  pm2_5: number | null;
  source: string;
  is_fallback: boolean;
}

export interface WalkabilityResponse {
  lat: number;
  lng: number;
  radius_m: number;
  score: number;
  label: string;
  verified_report_count: number;
  disability_barrier_count: number;
  environment: EnvironmentalConditions;
}

export interface DominantIssue {
  category: ReportCategory;
  count: number;
}

export interface AreaInsightResponse {
  lat: number;
  lng: number;
  radius_m: number;
  total_verified_reports: number;
  disability_barrier_ratio: number;
  dominant_issues: DominantIssue[];
  walkability_score: number;
  environment: EnvironmentalConditions;
}
