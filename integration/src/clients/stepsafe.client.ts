import { env } from "../config/env";
import { TtlCache } from "../utils/ttlCache";

export type SourceState = "live" | "cached" | "stale_cache" | "unavailable";

export interface SourceResult<T> {
  source: string;
  state: SourceState;
  savedAt?: string;
  error?: string;
  data: T | null;
}

export interface StepSafeWalkability {
  lat: number;
  lng: number;
  radius_m: number;
  score: number;
  label: string;
  verified_report_count: number;
  disability_barrier_count: number;
  environment: {
    temperature_c: number | null;
    rain_mm: number | null;
    european_aqi: number | null;
    pm2_5: number | null;
    source: string;
    is_fallback: boolean;
  };
}

export interface StepSafeInsight {
  lat: number;
  lng: number;
  radius_m: number;
  total_verified_reports: number;
  disability_barrier_ratio: number;
  dominant_issues: Array<{ category: string; count: number }>;
  walkability_score: number;
}

const walkabilityCache = new TtlCache<StepSafeWalkability>(env.CACHE_TTL_MS);
const insightCache = new TtlCache<StepSafeInsight>(env.CACHE_TTL_MS);

export async function fetchStepSafeWalkability(
  lat: number,
  lng: number,
  radius = 500
): Promise<SourceResult<StepSafeWalkability>> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)},${radius}`;
  const fresh = walkabilityCache.getFresh(key);
  if (fresh) {
    return { source: "stepsafe", state: "cached", savedAt: fresh.savedAt, data: fresh.value };
  }

  try {
    const url = `${env.STEPSAFE_API_URL.replace(/\/+$/, "")}/walkability?lat=${lat}&lng=${lng}&radius=${radius}`;
    const res = await fetch(url, {
      headers: { "X-API-Key": env.STEPSAFE_API_KEY },
      signal: AbortSignal.timeout(env.UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as StepSafeWalkability;
    const savedAt = walkabilityCache.set(key, data);
    return { source: "stepsafe", state: "live", savedAt, data };
  } catch (err) {
    const stale = walkabilityCache.getStale(key);
    const message = err instanceof Error ? err.message : "StepSafe tidak terjangkau";
    if (stale) {
      return {
        source: "stepsafe",
        state: "stale_cache",
        savedAt: stale.savedAt,
        error: message,
        data: stale.value,
      };
    }
    return { source: "stepsafe", state: "unavailable", error: message, data: null };
  }
}

export async function fetchStepSafeInsight(
  lat: number,
  lng: number,
  radius = 500
): Promise<SourceResult<StepSafeInsight>> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)},${radius}`;
  const fresh = insightCache.getFresh(key);
  if (fresh) {
    return { source: "stepsafe", state: "cached", savedAt: fresh.savedAt, data: fresh.value };
  }

  try {
    const url = `${env.STEPSAFE_API_URL.replace(/\/+$/, "")}/insights?lat=${lat}&lng=${lng}&radius=${radius}`;
    const res = await fetch(url, {
      headers: { "X-API-Key": env.STEPSAFE_API_KEY },
      signal: AbortSignal.timeout(env.UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as StepSafeInsight;
    const savedAt = insightCache.set(key, data);
    return { source: "stepsafe", state: "live", savedAt, data };
  } catch (err) {
    const stale = insightCache.getStale(key);
    const message = err instanceof Error ? err.message : "StepSafe insight tidak terjangkau";
    if (stale) {
      return {
        source: "stepsafe",
        state: "stale_cache",
        savedAt: stale.savedAt,
        error: message,
        data: stale.value,
      };
    }
    return { source: "stepsafe", state: "unavailable", error: message, data: null };
  }
}
