import { env } from "../config/env";
import { TtlCache } from "../utils/ttlCache";
import { SourceResult } from "./stepsafe.client";

export interface CuliNearSpot {
  id: string;
  nama: string;
  jenis: string;
  kota: string;
  alamat?: string;
  lat: number;
  lng: number;
  jam_buka?: string;
  jam_tutup?: string;
  fasilitas_umum?: string[];
  fasilitas_khusus?: string[];
  cerita?: string;
  gambar?: string;
  status_kurasi?: string;
}

export interface CuliNearReview {
  id: string;
  tempat_id: string;
  penulis: string;
  persona: string;
  rating: number;
  komentar: string;
}

const spotsCache = new TtlCache<CuliNearSpot[]>(env.CACHE_TTL_MS);
const spotDetailCache = new TtlCache<CuliNearSpot>(env.CACHE_TTL_MS);
const reviewsCache = new TtlCache<CuliNearReview[]>(env.CACHE_TTL_MS);

export async function fetchCuliNearSpots(options?: {
  filter?: string;
  perPage?: number;
}): Promise<SourceResult<CuliNearSpot[]>> {
  if (!env.CULINEAR_API_KEY) {
    return {
      source: "culinear",
      state: "unavailable",
      error: "CULINEAR_API_KEY belum diatur di integration/.env.",
      data: null,
    };
  }

  const perPage = options?.perPage ?? 20;
  const filter = options?.filter?.trim() ?? "";
  const key = `list|${perPage}|${filter}`;

  const fresh = spotsCache.getFresh(key);
  if (fresh) {
    return { source: "culinear", state: "cached", savedAt: fresh.savedAt, data: fresh.value };
  }

  try {
    const params = new URLSearchParams({ perPage: String(perPage) });
    if (filter) params.set("filter", filter);
    const url = `${env.CULINEAR_API_URL.replace(/\/+$/, "")}/partner/tempat?${params.toString()}`;
    const res = await fetch(url, {
      headers: { "X-API-Key": env.CULINEAR_API_KEY },
      signal: AbortSignal.timeout(env.UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`CuliNear HTTP ${res.status}`);
    }
    const payload = (await res.json()) as { items?: CuliNearSpot[] };
    const items = Array.isArray(payload.items) ? payload.items : [];
    const savedAt = spotsCache.set(key, items);
    return { source: "culinear", state: "live", savedAt, data: items };
  } catch (err) {
    const stale = spotsCache.getStale(key);
    const message = err instanceof Error ? err.message : "CuliNear tidak terjangkau";
    if (stale) {
      return {
        source: "culinear",
        state: "stale_cache",
        savedAt: stale.savedAt,
        error: message,
        data: stale.value,
      };
    }
    return { source: "culinear", state: "unavailable", error: message, data: null };
  }
}

export async function fetchCuliNearSpotById(id: string): Promise<SourceResult<CuliNearSpot>> {
  if (!env.CULINEAR_API_KEY) {
    return {
      source: "culinear",
      state: "unavailable",
      error: "CULINEAR_API_KEY belum diatur di integration/.env.",
      data: null,
    };
  }

  const fresh = spotDetailCache.getFresh(id);
  if (fresh) {
    return { source: "culinear", state: "cached", savedAt: fresh.savedAt, data: fresh.value };
  }

  try {
    const url = `${env.CULINEAR_API_URL.replace(/\/+$/, "")}/partner/tempat/${encodeURIComponent(id)}`;
    const res = await fetch(url, {
      headers: { "X-API-Key": env.CULINEAR_API_KEY },
      signal: AbortSignal.timeout(env.UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`CuliNear HTTP ${res.status}`);
    }
    const data = (await res.json()) as CuliNearSpot;
    const savedAt = spotDetailCache.set(id, data);
    return { source: "culinear", state: "live", savedAt, data };
  } catch (err) {
    const stale = spotDetailCache.getStale(id);
    const message = err instanceof Error ? err.message : "CuliNear detail tidak terjangkau";
    if (stale) {
      return {
        source: "culinear",
        state: "stale_cache",
        savedAt: stale.savedAt,
        error: message,
        data: stale.value,
      };
    }
    return { source: "culinear", state: "unavailable", error: message, data: null };
  }
}

export async function fetchCuliNearReviews(
  tempatId: string,
  persona?: string
): Promise<SourceResult<CuliNearReview[]>> {
  if (!env.CULINEAR_API_KEY) {
    return {
      source: "culinear",
      state: "unavailable",
      error: "CULINEAR_API_KEY belum diatur di integration/.env.",
      data: null,
    };
  }

  const filterExpr = persona
    ? `tempat_id='${tempatId}' && persona='${persona}'`
    : `tempat_id='${tempatId}'`;
  const key = `reviews|${filterExpr}`;

  const fresh = reviewsCache.getFresh(key);
  if (fresh) {
    return { source: "culinear", state: "cached", savedAt: fresh.savedAt, data: fresh.value };
  }

  try {
    const params = new URLSearchParams({ filter: filterExpr, perPage: "10" });
    const url = `${env.CULINEAR_API_URL.replace(/\/+$/, "")}/partner/ulasan?${params.toString()}`;
    const res = await fetch(url, {
      headers: { "X-API-Key": env.CULINEAR_API_KEY },
      signal: AbortSignal.timeout(env.UPSTREAM_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new Error(`CuliNear HTTP ${res.status}`);
    }
    const payload = (await res.json()) as { items?: CuliNearReview[] };
    const items = Array.isArray(payload.items) ? payload.items : [];
    const savedAt = reviewsCache.set(key, items);
    return { source: "culinear", state: "live", savedAt, data: items };
  } catch (err) {
    const stale = reviewsCache.getStale(key);
    const message = err instanceof Error ? err.message : "CuliNear ulasan tidak terjangkau";
    if (stale) {
      return {
        source: "culinear",
        state: "stale_cache",
        savedAt: stale.savedAt,
        error: message,
        data: stale.value,
      };
    }
    return { source: "culinear", state: "unavailable", error: message, data: null };
  }
}
