import { env } from "../config/env";
import { TtlCache } from "../utils/ttlCache";
import { SourceResult } from "./stepsafe.client";

export interface BerangkatPasPreview {
  arrivalAt: string;
  departAt: string;
  totalMinutes: number;
  routeMinutes: number;
  weatherMinutes: number;
  bufferMinutes: number;
  estimate: string | null;
  sourceStatus: {
    route: string;
    weather: string;
  };
}

export interface DeparturePreviewInput {
  origin: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  date: string;
  arrivalTime: string;
  mode: "walk" | "motorcycle" | "car";
}

const previewCache = new TtlCache<BerangkatPasPreview>(env.CACHE_TTL_MS);

export async function fetchBerangkatPasPreview(
  input: DeparturePreviewInput
): Promise<SourceResult<BerangkatPasPreview>> {
  if (!env.BERANGKATPAS_API_KEY) {
    return {
      source: "berangkatpas",
      state: "unavailable",
      error: "BERANGKATPAS_API_KEY belum diatur di integration/.env.",
      data: null,
    };
  }

  const key = [
    input.origin.lat.toFixed(4),
    input.origin.lng.toFixed(4),
    input.destination.lat.toFixed(4),
    input.destination.lng.toFixed(4),
    input.date,
    input.arrivalTime,
    input.mode,
  ].join("|");

  const fresh = previewCache.getFresh(key);
  if (fresh) {
    return { source: "berangkatpas", state: "cached", savedAt: fresh.savedAt, data: fresh.value };
  }

  try {
    const url = `${env.BERANGKATPAS_API_URL.replace(/\/+$/, "")}/api/v1/recommendations/preview`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": env.BERANGKATPAS_API_KEY,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(env.UPSTREAM_TIMEOUT_MS),
    });

    const payload = (await res.json().catch(() => null)) as
      | BerangkatPasPreview
      | { error?: { code?: string; message?: string } }
      | null;

    if (!res.ok) {
      const errObj = payload && "error" in payload ? payload.error : undefined;
      throw new Error(
        `BerangkatPas HTTP ${res.status}${errObj?.code ? ` (${errObj.code})` : ""}: ${errObj?.message ?? "gagal"}`
      );
    }

    const data = payload as BerangkatPasPreview;
    const savedAt = previewCache.set(key, data);
    return { source: "berangkatpas", state: "live", savedAt, data };
  } catch (err) {
    const stale = previewCache.getStale(key);
    const message = err instanceof Error ? err.message : "BerangkatPas tidak terjangkau";
    if (stale) {
      return {
        source: "berangkatpas",
        state: "stale_cache",
        savedAt: stale.savedAt,
        error: message,
        data: stale.value,
      };
    }
    return { source: "berangkatpas", state: "unavailable", error: message, data: null };
  }
}
