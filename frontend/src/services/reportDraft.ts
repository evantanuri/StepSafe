import AsyncStorage from '@react-native-async-storage/async-storage';
import { REPORT_CATEGORIES } from '../types/api';
import type { ReportFormValues } from '../utils/validators';

// Draf form laporan disimpan lokal agar isian tidak hilang saat sesi berakhir,
// aplikasi ditutup, atau pengiriman gagal. Draf dihapus setelah server
// mengonfirmasi laporan tersimpan.

const DRAFT_KEY = '@stepsafe/report-draft';

export async function loadReportDraft(): Promise<ReportFormValues | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReportFormValues>;
    const category = REPORT_CATEGORIES.find((item) => item === parsed.category) ?? null;
    return {
      latitude: typeof parsed.latitude === 'string' ? parsed.latitude : '',
      longitude: typeof parsed.longitude === 'string' ? parsed.longitude : '',
      category,
      severity: typeof parsed.severity === 'number' ? parsed.severity : null,
      isDisabilityBarrier: parsed.isDisabilityBarrier === true,
      description: typeof parsed.description === 'string' ? parsed.description : '',
    };
  } catch {
    return null;
  }
}

export async function saveReportDraft(values: ReportFormValues): Promise<void> {
  try {
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(values));
  } catch {
    // Draf hanya bantuan; kegagalan simpan tidak menghentikan pengisian form.
  }
}

export async function clearReportDraft(): Promise<void> {
  try {
    await AsyncStorage.removeItem(DRAFT_KEY);
  } catch {
    // Abaikan.
  }
}

export function isDraftEmpty(values: ReportFormValues): boolean {
  return (
    !values.category &&
    values.severity === null &&
    !values.isDisabilityBarrier &&
    values.description.trim() === ''
  );
}
