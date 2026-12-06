// Geometri logo StepSafe: huruf S isometrik dari 9 balok bergaya LEGO.
// Sumber tunggal untuk komponen AnimatedLogo dan mockup Figma
// (StepSafe UI Mobile > 01 Splash > Animated logo). Jangan ubah tanpa
// memperbarui keduanya.
//
// Diukur dari stepsafe_logo_user_arrangement_clean.png: grid isometrik 30 derajat,
// tinggi sisi 0,733 sel, 4x4 bintil per balok.

export const LOGO_COLORS = {
  top: '#F5A30F',
  left: '#E69500',
  right: '#8C5200',
  seamLight: '#D48C00',
  seamDark: '#7A4700',
  studTop: '#FBB43A',
  studSide: '#C98300',
} as const;

const COS30 = Math.cos(Math.PI / 6);
const SIDE_HEIGHT = 0.733;
const STUD_RADIUS = 0.075;
const STUDS_PER_SIDE = 4;

/** Sel balok dalam urutan lompatan, mengikuti jalur huruf S dari ujung atas ke ujung bawah. */
export const LOGO_CELLS: readonly (readonly [number, number])[] = [
  [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 3], [2, 4], [1, 4],
];

/** Urutan gambar (belakang ke depan) agar balok depan menutupi balok belakang. */
export const PAINT_ORDER: readonly number[] = LOGO_CELLS.map((_, i) => i).sort((a, b) => {
  const [ai, aj] = LOGO_CELLS[a];
  const [bi, bj] = LOGO_CELLS[b];
  return ai + aj - (bi + bj) || ai - bi;
});

/** Waktu animasi, sama dengan keyframe di Figma (detik dikonversi ke ms). */
export const HOP_TIMING = {
  staggerMs: 150,
  upMs: 180,
  downMs: 180,
  restMs: 500,
  /** Tinggi lompatan relatif terhadap lebar logo (14 px pada lebar 220 px). */
  liftRatio: 14 / 220,
} as const;

export const HOP_CYCLE_MS =
  (LOGO_CELLS.length - 1) * HOP_TIMING.staggerMs + HOP_TIMING.upMs + HOP_TIMING.downMs + HOP_TIMING.restMs;

type Point = [number, number];

const iso = (u: number, v: number): Point => [(u - v) * COS30, (u + v) * 0.5];

const allCorners = LOGO_CELLS.flatMap(([i, j]) => [iso(i, j), iso(i + 1, j), iso(i + 1, j + 1), iso(i, j + 1)]);
const X_MIN = Math.min(...allCorners.map((p) => p[0]));
const X_MAX = Math.max(...allCorners.map((p) => p[0]));
const Y_MAX = Math.max(...LOGO_CELLS.map(([i, j]) => iso(i + 1, j + 1)[1])) + SIDE_HEIGHT;

/** Ukuran logo dalam satuan sel. */
export const LOGO_SIZE = { width: X_MAX - X_MIN, height: Y_MAX };

export interface BlockShape {
  /** Posisi kiri atas balok dalam satuan sel, relatif terhadap logo. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Poligon dalam koordinat lokal balok (satuan sel). */
  top: Point[];
  left: Point[];
  right: Point[];
  studs: Point[];
  studRx: number;
  studRy: number;
  studDrop: number;
}

export function blockShape(index: number): BlockShape {
  const [i, j] = LOGO_CELLS[index];
  const a = iso(i, j);
  const b = iso(i + 1, j);
  const c = iso(i + 1, j + 1);
  const d = iso(i, j + 1);
  const ox = d[0];
  const oy = a[1];
  const local = (p: Point, dy = 0): Point => [p[0] - ox, p[1] - oy + dy];
  const studs: Point[] = [];
  for (let k = 0; k < STUDS_PER_SIDE; k++) {
    for (let l = 0; l < STUDS_PER_SIDE; l++) {
      studs.push(local(iso(i + (k + 0.5) / STUDS_PER_SIDE, j + (l + 0.5) / STUDS_PER_SIDE)));
    }
  }
  return {
    x: ox - X_MIN,
    y: oy,
    width: 2 * COS30,
    height: 1 + SIDE_HEIGHT,
    top: [local(a), local(b), local(c), local(d)],
    left: [local(d), local(c), local(c, SIDE_HEIGHT), local(d, SIDE_HEIGHT)],
    right: [local(c), local(b), local(b, SIDE_HEIGHT), local(c, SIDE_HEIGHT)],
    studs,
    studRx: STUD_RADIUS * Math.SQRT2 * COS30,
    studRy: STUD_RADIUS * Math.SQRT2 * 0.5,
    studDrop: 0.03,
  };
}

export const toPoints = (points: Point[], scale: number): string =>
  points.map(([x, y]) => `${(x * scale).toFixed(2)},${(y * scale).toFixed(2)}`).join(' ');
