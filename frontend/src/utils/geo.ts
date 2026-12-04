export interface Coordinates {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_METERS = 6_371_000;

/** Rumus Haversine, sama dengan backend/src/utils/geo.ts. */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Delta region peta agar lingkaran radius terlihat utuh. */
export function regionForRadius(center: Coordinates, radiusMeters: number) {
  const latitudeDelta = Math.max((radiusMeters * 2.6) / 111_000, 0.004);
  const longitudeDelta =
    latitudeDelta / Math.max(Math.cos((center.latitude * Math.PI) / 180), 0.2);
  return { ...center, latitudeDelta, longitudeDelta };
}

/**
 * Tautan Google Maps untuk rute jalan kaki. StepSafe tidak menghitung rute
 * sendiri; aplikasi peta eksternal yang menyusun rutenya.
 */
export function walkingDirectionsUrl(destination: Coordinates, origin?: Coordinates): string {
  const dest = `${destination.latitude},${destination.longitude}`;
  const originPart = origin ? `&origin=${origin.latitude},${origin.longitude}` : '';
  return `https://www.google.com/maps/dir/?api=1${originPart}&destination=${dest}&travelmode=walking`;
}
