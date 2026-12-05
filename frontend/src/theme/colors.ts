// Palet neo-brutalist StepSafe, sama dengan variabel "StepSafe" di Figma.
// Amber dari logo untuk aksi utama, garis tinta tegas, latar krem.
// Status selalu disertai teks dan ikon, tidak hanya warna.
import type { ViewStyle } from 'react-native';

export const COLORS = {
  /** Amber logo. Dipakai sebagai isian (tombol, header, chip aktif), bukan warna teks di latar terang. */
  primary: '#F5A30F',
  primaryDark: '#E69500',
  /** Amber gelap untuk teks dan tautan di latar terang (kontras cukup). */
  primaryDeep: '#8C5200',
  primarySoft: '#FFE7B8',
  /** Teks dan ikon di atas amber. */
  onPrimary: '#111111',
  ink: '#111111',
  navy: '#13233A',
  navySoft: '#1E3354',
  onDark: '#FFF6E5',
  accent: '#C2410C',
  accentSoft: '#FFD9C2',
  background: '#FFF6E5',
  card: '#FFFFFF',
  surfaceMuted: '#F3EAD7',
  text: '#111111',
  muted: '#4A4A4A',
  mutedSoft: '#F3EAD7',
  border: '#111111',
  placeholder: '#7A7266',
  /** Garis pemisah tipis di dalam kartu. */
  divider: '#E6D9BF',
  danger: '#B91C1C',
  dangerSoft: '#FFD0D0',
  onDanger: '#FFFFFF',
  warning: '#8C5200',
  warningSoft: '#FFE7B8',
  success: '#1E7B3A',
  successSoft: '#C9F2D3',
  info: '#1D4ED8',
  infoSoft: '#D6E4FF',
  shadow: '#111111',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** Tebal garis tinta standar. */
export const BORDER = 2;

/** Bayangan tegas tanpa blur (gaya "Brutal/Shadow" di Figma). */
export function hardShadow(offset: 2 | 4 | 6 = 4, color: string = COLORS.ink): ViewStyle {
  return { boxShadow: `${offset}px ${offset}px 0px 0px ${color}` };
}

/** Kartu standar: putih, garis tinta, bayangan 4 px. */
export const BRUTAL_CARD: ViewStyle = {
  backgroundColor: COLORS.card,
  borderWidth: BORDER,
  borderColor: COLORS.ink,
  borderRadius: RADIUS.lg,
  ...hardShadow(4),
};
