const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/**
 * Tinggi peta di tab Peta, mengikuti tinggi layar perangkat.
 * Ringkas: sekitar sepertiga layar agar skor dan daftar tetap terlihat.
 * Diperbesar: sekitar 62% layar untuk menjelajah peta.
 */
export function mapHeightFor(windowHeight: number, expanded: boolean): number {
  return expanded
    ? Math.round(clamp(windowHeight * 0.62, 360, 640))
    : Math.round(clamp(windowHeight * 0.34, 220, 340));
}

/**
 * Titik berhenti lembar daftar di tab Peta, berupa posisi atas lembar dari atas layar:
 * [layar penuh tanpa peta, posisi awal (peta ringkas), rendah (peta diperbesar)].
 * Posisi rendah menyisakan minimal 140 dp lembar agar pegangan dan judul tetap terlihat.
 */
export function sheetSnapPoints(containerHeight: number, windowHeight: number): [number, number, number] {
  const mid = Math.min(mapHeightFor(windowHeight, false), Math.max(containerHeight - 200, 0));
  const low = Math.max(mid, Math.min(mapHeightFor(windowHeight, true), containerHeight - 140));
  return [0, mid, low];
}
