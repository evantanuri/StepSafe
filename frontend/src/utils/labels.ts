import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { COLORS } from '../theme/colors';
import type { ReportCategory, ReportStatus, ValidationAction } from '../types/api';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const CATEGORY_INFO: Record<ReportCategory, { label: string; icon: IconName }> = {
  broken_surface: { label: 'Permukaan rusak', icon: 'construct-outline' },
  blocked_path: { label: 'Jalur terhalang', icon: 'hand-left-outline' },
  no_ramp: { label: 'Tidak ada ramp', icon: 'accessibility-outline' },
  no_tactile_paving: { label: 'Tidak ada jalur pemandu', icon: 'walk-outline' },
  poor_lighting: { label: 'Penerangan kurang', icon: 'bulb-outline' },
  flooding: { label: 'Tergenang air', icon: 'water-outline' },
  good_condition: { label: 'Kondisi baik', icon: 'checkmark-circle-outline' },
};

export const STATUS_INFO: Record<
  ReportStatus,
  { label: string; description: string; color: string; background: string; icon: IconName }
> = {
  pending: {
    label: 'Menunggu verifikasi',
    description: 'Belum mendapat 2 konfirmasi dari pengguna lain. Belum dihitung dalam skor.',
    color: COLORS.warning,
    background: COLORS.warningSoft,
    icon: 'time-outline',
  },
  verified: {
    label: 'Terverifikasi',
    description: 'Dikonfirmasi minimal 2 pengguna lain dan dihitung dalam skor area.',
    color: COLORS.success,
    background: COLORS.successSoft,
    icon: 'shield-checkmark-outline',
  },
  rejected: {
    label: 'Ditolak',
    description: 'Ditolak minimal 2 pengguna lain. Tidak dihitung dalam skor.',
    color: COLORS.danger,
    background: COLORS.dangerSoft,
    icon: 'close-circle-outline',
  },
  resolved: {
    label: 'Sudah teratasi',
    description: 'Minimal 2 pengguna lain menyatakan kondisi sudah diperbaiki.',
    color: COLORS.info,
    background: COLORS.infoSoft,
    icon: 'checkmark-done-outline',
  },
  expired: {
    label: 'Kedaluwarsa',
    description: 'Lewat masa berlaku 7 hari. Kondisi di lokasi perlu diperiksa ulang.',
    color: COLORS.muted,
    background: COLORS.mutedSoft,
    icon: 'hourglass-outline',
  },
};

export const SEVERITY_LABELS: Record<number, string> = {
  1: 'Sangat ringan',
  2: 'Ringan',
  3: 'Sedang',
  4: 'Berat',
  5: 'Sangat berat',
};

export const ACTION_INFO: Record<
  ValidationAction,
  { label: string; question: string; consequence: string; icon: IconName }
> = {
  confirm: {
    label: 'Masih terjadi',
    question: 'Konfirmasi kondisi ini masih terjadi?',
    consequence: 'Dua konfirmasi dari akun berbeda membuat laporan terverifikasi dan dihitung dalam skor area.',
    icon: 'checkmark-circle-outline',
  },
  reject: {
    label: 'Tidak sesuai',
    question: 'Tandai laporan ini tidak sesuai kondisi di lokasi?',
    consequence: 'Dua penolakan dari akun berbeda membuat laporan ditolak.',
    icon: 'close-circle-outline',
  },
  resolve: {
    label: 'Sudah teratasi',
    question: 'Nyatakan kondisi ini sudah diperbaiki?',
    consequence: 'Dua pernyataan dari akun berbeda membuat laporan berstatus teratasi.',
    icon: 'checkmark-done-outline',
  },
};

/**
 * Jenis pin di peta. Di Android, react-native-maps hanya memakai HUE dari
 * pinColor (MapMarkerManager: Color.colorToHSV), sehingga warna seperti
 * "orange", "tan", dan "linen" tampil sama. Setiap jenis diberi hue yang
 * berjauhan, dan legenda memakai warna yang sama persis.
 */
export type PinKind = 'verified' | 'pending' | 'good' | 'resolved' | 'expired' | 'rejected' | 'center';

export const PIN_STYLES: Record<PinKind, { color: string; label: string }> = {
  center: { color: '#2B4ED9', label: 'Titik area' }, // hue 228
  verified: { color: '#D92B2B', label: 'Hambatan terverifikasi' }, // hue 0
  pending: { color: '#E68422', label: 'Menunggu verifikasi' }, // hue 30
  good: { color: '#29A634', label: 'Kondisi baik' }, // hue 125
  resolved: { color: '#1DA4BF', label: 'Sudah teratasi' }, // hue 190
  expired: { color: '#C7C11E', label: 'Kedaluwarsa' }, // hue 58
  rejected: { color: '#B23EB2', label: 'Ditolak' }, // hue 300
};

/** Urutan tampil di legenda. */
export const PIN_KIND_ORDER: PinKind[] = [
  'center',
  'verified',
  'pending',
  'good',
  'resolved',
  'expired',
  'rejected',
];

/** Laporan "kondisi baik" yang masih aktif memakai pin hijau agar tidak terbaca sebagai hambatan. */
export function pinKindFor(category: ReportCategory, status: ReportStatus): PinKind {
  if (status === 'pending' || status === 'verified') {
    return category === 'good_condition' ? 'good' : status;
  }
  return status;
}

export function pinColorFor(category: ReportCategory, status: ReportStatus): string {
  return PIN_STYLES[pinKindFor(category, status)].color;
}

/** Jenis pin yang benar-benar tampil, ditambah titik area, sesuai urutan legenda. */
export function legendKindsFor(
  reports: { category: ReportCategory; status: ReportStatus }[],
): PinKind[] {
  const present = new Set<PinKind>(['center']);
  for (const report of reports) present.add(pinKindFor(report.category, report.status));
  return PIN_KIND_ORDER.filter((kind) => present.has(kind));
}
