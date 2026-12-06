import { CONSENSUS_THRESHOLD } from '../config/env';
import type { SidewalkReport, ValidationAction } from '../types/api';

// Aturan tombol validasi, diturunkan dari reporting.service.ts di backend:
// - satu akun hanya bisa memvalidasi satu kali per laporan, apa pun aksinya;
// - server tetap menerima validasi pada laporan verified/rejected/resolved
//   walaupun status tidak berubah, sehingga kesempatan akun terbuang;
// - confirm dan reject hanya bermakna saat pending;
// - resolve bermakna saat pending atau verified.

export interface ValidationAvailability {
  actions: ValidationAction[];
  reason: string | null;
}

export function getValidationAvailability(
  report: Pick<SidewalkReport, 'status' | 'reporter_id'>,
  currentUserId: number | null | undefined,
  alreadyValidated: boolean,
): ValidationAvailability {
  if (currentUserId === null || currentUserId === undefined) {
    return { actions: [], reason: 'Masuk terlebih dahulu untuk memvalidasi laporan.' };
  }
  if (report.reporter_id === currentUserId) {
    return {
      actions: [],
      reason: 'Ini laporanmu. Pelapor tidak dapat memvalidasi laporannya sendiri.',
    };
  }
  if (alreadyValidated) {
    return {
      actions: [],
      reason: 'Kamu sudah memvalidasi laporan ini. Satu akun hanya bisa memvalidasi satu kali.',
    };
  }
  switch (report.status) {
    case 'pending':
      return { actions: ['confirm', 'reject', 'resolve'], reason: null };
    case 'verified':
      return { actions: ['resolve'], reason: null };
    case 'rejected':
      return { actions: [], reason: 'Laporan sudah ditolak komunitas.' };
    case 'resolved':
      return { actions: [], reason: 'Laporan sudah dinyatakan teratasi.' };
    case 'expired':
      return { actions: [], reason: 'Laporan sudah kedaluwarsa dan perlu dilaporkan ulang bila masih terjadi.' };
    default:
      return { actions: [], reason: null };
  }
}

export interface ConsensusProgress {
  action: ValidationAction;
  count: number;
  threshold: number;
}

export function getConsensusProgress(
  report: Pick<SidewalkReport, 'confirm_count' | 'reject_count' | 'resolve_count'>,
): ConsensusProgress[] {
  return [
    { action: 'confirm', count: report.confirm_count, threshold: CONSENSUS_THRESHOLD },
    { action: 'reject', count: report.reject_count, threshold: CONSENSUS_THRESHOLD },
    { action: 'resolve', count: report.resolve_count, threshold: CONSENSUS_THRESHOLD },
  ];
}

/** Laporan yang masih relevan untuk kondisi lapangan saat ini. */
export function isActiveReport(report: Pick<SidewalkReport, 'status'>): boolean {
  return report.status === 'pending' || report.status === 'verified';
}
