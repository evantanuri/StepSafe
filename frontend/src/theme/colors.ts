// Palet StepSafe: hijau teal untuk "aman berjalan", oranye untuk peringatan.
// Status selalu disertai teks dan ikon, tidak hanya warna.

export const COLORS = {
  primary: '#0F5C55',
  primaryDark: '#0A433E',
  primarySoft: '#E3F1EF',
  accent: '#C2410C',
  background: '#F4F6F5',
  card: '#FFFFFF',
  text: '#1F2937',
  muted: '#5B6470',
  mutedSoft: '#EEF0F2',
  border: '#D1D5DB',
  onPrimary: '#FFFFFF',
  danger: '#B91C1C',
  dangerSoft: '#FDECEC',
  warning: '#9A5B00',
  warningSoft: '#FFF4DB',
  success: '#166534',
  successSoft: '#E8F5EC',
  info: '#1D4ED8',
  infoSoft: '#E8EEFD',
  shadow: '#000000',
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
