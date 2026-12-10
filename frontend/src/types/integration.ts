// Kontrak layanan integrasi Tugas 3 (integration/src/modules/planner).
// Tipe "Raw*" mengikuti JSON yang dikirim layanan integrasi apa adanya;
// tipe tanpa awalan adalah model aplikasi setelah dipetakan.

/** Status satu sumber upstream menurut layanan integrasi. */
export type UpstreamState = 'live' | 'cached' | 'stale_cache' | 'unavailable';

export interface RawSourceResult<T> {
  source: string;
  state: UpstreamState;
  savedAt?: string;
  error?: string;
  data: T | null;
}

export interface RawDestination {
  id: string;
  name: string;
  type: string;
  category?: string;
  city?: string;
  address?: string;
  latitude: number;
  longitude: number;
  distance_m: number | null;
  open_hours: string | null;
  accessibility_facilities?: string[];
  general_facilities?: string[];
  description?: string;
}

export interface RawDestinationsResponse {
  status: UpstreamState;
  savedAt?: string;
  error?: string;
  count: number;
  destinations: RawDestination[];
  attribution?: string;
}

export interface RawDeparturePreview {
  arrivalAt: string;
  departAt: string;
  totalMinutes: number;
  routeMinutes: number;
  weatherMinutes: number;
  bufferMinutes: number;
  estimate: string | null;
}

export interface RawReview {
  id: string;
  tempat_id: string;
  penulis: string;
  persona: string;
  rating: number;
  komentar: string;
}

export interface RawTripPlanResponse {
  sources: {
    berangkatpas: RawSourceResult<RawDeparturePreview>;
    culinear_reviews: RawSourceResult<RawReview[]> | null;
  };
  attributions?: string[];
}

export type TravelMode = 'walk' | 'motorcycle' | 'car';

export interface TripPlanInput {
  origin: { lat: number; lng: number; label?: string };
  destination: { lat: number; lng: number; label?: string };
  tempatId: string;
  /** YYYY-MM-DD, tanggal lokal WIB. */
  date: string;
  /** HH:mm, jam tiba WIB. */
  arrivalTime: string;
  mode: TravelMode;
}

/**
 * Yang ditampilkan untuk satu sumber:
 * - live: data segar (termasuk cache normal di layanan integrasi), tanpa penanda.
 * - stale: data tersimpan lama karena sumber gagal, dengan waktu simpan.
 * - unavailable: sumber gagal dan belum ada salinan tersimpan.
 */
export type SourceView = 'live' | 'stale' | 'unavailable';

export interface SourceOutcome<T> {
  view: SourceView;
  data: T | null;
  savedAt?: string;
  message?: string;
}

export interface Destination {
  id: string;
  name: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  /** Contoh "10.00-21.00". */
  openHours: string | null;
  accessibilityFacilities: string[];
  generalFacilities: string[];
  description: string;
}

export interface Departure {
  /** Contoh "11.32". */
  departAt: string;
  arrivalAt: string;
  totalMinutes: number;
  routeMinutes: number;
  weatherMinutes: number;
  bufferMinutes: number;
  /** Mode motor memakai profil mobil OSRM sebagai pendekatan. */
  isApproximation: boolean;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  comment: string;
}

export interface DestinationList {
  isDemo: boolean;
  destinations: SourceOutcome<Destination[]>;
}

export interface TripPlan {
  isDemo: boolean;
  departure: SourceOutcome<Departure>;
  reviews: SourceOutcome<Review[]>;
}
