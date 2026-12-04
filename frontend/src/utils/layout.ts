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
