import {
  BerangkatPasPreview,
  fetchBerangkatPasPreview,
} from "../../clients/berangkatpas.client";
import {
  CuliNearReview,
  CuliNearSpot,
  fetchCuliNearReviews,
  fetchCuliNearSpotById,
  fetchCuliNearSpots,
} from "../../clients/culinear.client";
import {
  fetchStepSafeInsight,
  fetchStepSafeWalkability,
  SourceResult,
  StepSafeInsight,
  StepSafeWalkability,
} from "../../clients/stepsafe.client";

export interface TripPlanInput {
  origin: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  tempat_id?: string;
  date: string;
  arrivalTime: string;
  mode: "walk" | "motorcycle" | "car";
  radius: number;
}

export interface IntegratedTripPlanResponse {
  summary: {
    origin: { lat: number; lng: number; label?: string };
    destination: { lat: number; lng: number; label?: string };
    walkability_score: number | null;
    walkability_label: string | null;
    disability_barrier_count: number | null;
    recommended_depart_at: string | null;
    total_travel_minutes: number | null;
    culinear_spot_name: string | null;
    accessibility_facilities: string[];
    advisory: string;
  };
  sources: {
    stepsafe_walkability: SourceResult<StepSafeWalkability>;
    stepsafe_insight: SourceResult<StepSafeInsight>;
    berangkatpas: SourceResult<BerangkatPasPreview>;
    culinear_spot: SourceResult<CuliNearSpot> | null;
    culinear_reviews: SourceResult<CuliNearReview[]> | null;
  };
  attributions: string[];
}

function buildAdvisory(
  walk: StepSafeWalkability | null,
  dep: BerangkatPasPreview | null,
  spot: CuliNearSpot | null
): string {
  const parts: string[] = [];

  if (walk) {
    parts.push(
      `Walkability tujuan ${walk.score}/100 (${walk.label}) dengan ${walk.disability_barrier_count} hambatan disabilitas terverifikasi.`
    );
  } else {
    parts.push("Data walkability StepSafe sementara tidak tersedia.");
  }

  if (dep) {
    parts.push(
      `Disarankan berangkat pukul ${dep.departAt} (estimasi total ${dep.totalMinutes} menit termasuk buffer ${dep.bufferMinutes} menit).`
    );
  } else {
    parts.push("Estimasi jam berangkat BerangkatPas sementara tidak tersedia.");
  }

  if (spot?.fasilitas_khusus && spot.fasilitas_khusus.length > 0) {
    parts.push(`Fasilitas aksesibilitas di ${spot.nama}: ${spot.fasilitas_khusus.join(", ")}.`);
  }

  return parts.join(" ");
}

const EARTH_RADIUS_M = 6_371_000;

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function listAccessibleDestinations(options?: {
  lat?: number;
  lng?: number;
  radius?: number;
  accessibleOnly?: boolean;
  perPage?: number;
}) {
  const filter = options?.accessibleOnly
    ? "fasilitas_khusus?~'ramp' || fasilitas_khusus?~'akses_kursi_roda'"
    : undefined;
  const spotsRes = await fetchCuliNearSpots({ filter, perPage: options?.perPage ?? 30 });

  let destinations = (spotsRes.data ?? []).map((spot) => {
    const distance_m =
      options?.lat !== undefined && options?.lng !== undefined
        ? haversineMeters(options.lat, options.lng, spot.lat, spot.lng)
        : null;

    return {
      id: spot.id,
      name: spot.nama,
      type: "kuliner",
      category: spot.jenis,
      city: spot.kota,
      address: spot.alamat || spot.kota,
      latitude: spot.lat,
      longitude: spot.lng,
      distance_m,
      open_hours:
        spot.jam_buka && spot.jam_tutup ? `${spot.jam_buka}-${spot.jam_tutup}` : null,
      accessibility_facilities: spot.fasilitas_khusus ?? [],
      general_facilities: spot.fasilitas_umum ?? [],
      description: spot.cerita ?? "",
    };
  });

  if (options?.lat !== undefined && options?.lng !== undefined) {
    if (options.radius !== undefined) {
      destinations = destinations.filter(
        (d) => d.distance_m !== null && d.distance_m <= options.radius!
      );
    }
    destinations.sort((a, b) => (a.distance_m ?? 0) - (b.distance_m ?? 0));
  }

  return {
    status: spotsRes.state,
    savedAt: spotsRes.savedAt,
    error: spotsRes.error,
    count: destinations.length,
    destinations,
    attribution: "Data kuliner: CuliNear (K02 The Deadliners)",
  };
}

export async function buildIntegratedTripPlan(
  input: TripPlanInput
): Promise<IntegratedTripPlanResponse> {
  // Fetch all upstream services concurrently; each client handles timeout and cache fallback.
  const [walkRes, insightRes, berangkatRes, spotRes, reviewsRes] = await Promise.all([
    fetchStepSafeWalkability(input.destination.lat, input.destination.lng, input.radius),
    fetchStepSafeInsight(input.destination.lat, input.destination.lng, input.radius),
    fetchBerangkatPasPreview({
      origin: input.origin,
      destination: input.destination,
      date: input.date,
      arrivalTime: input.arrivalTime,
      mode: input.mode,
    }),
    input.tempat_id ? fetchCuliNearSpotById(input.tempat_id) : Promise.resolve(null),
    input.tempat_id
      ? fetchCuliNearReviews(input.tempat_id, "disabilitas")
      : Promise.resolve(null),
  ]);

  const walk = walkRes.data;
  const dep = berangkatRes.data;
  const spot = spotRes?.data ?? null;

  return {
    summary: {
      origin: input.origin,
      destination: input.destination,
      walkability_score: walk?.score ?? null,
      walkability_label: walk?.label ?? null,
      disability_barrier_count: walk?.disability_barrier_count ?? null,
      recommended_depart_at: dep?.departAt ?? null,
      total_travel_minutes: dep?.totalMinutes ?? null,
      culinear_spot_name: spot?.nama ?? null,
      accessibility_facilities: spot?.fasilitas_khusus ?? [],
      advisory: buildAdvisory(walk, dep, spot),
    },
    sources: {
      stepsafe_walkability: walkRes,
      stepsafe_insight: insightRes,
      berangkatpas: berangkatRes,
      culinear_spot: spotRes,
      culinear_reviews: reviewsRes,
    },
    attributions: [
      "Walkability & Laporan Trotoar: StepSafe (K01)",
      "Rute: OSRM / © OpenStreetMap contributors · Cuaca & AQI: Open-Meteo · Rekomendasi Berangkat: BerangkatPas",
      "Data kuliner: CuliNear (K02 The Deadliners)",
    ],
  };
}
