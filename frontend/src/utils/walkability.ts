import type { EnvironmentalConditions } from '../types/api';
import { formatNumber } from './format';

// Backend memberi skor 100 ("Sangat Layak") ketika radius belum punya laporan
// terverifikasi. Aplikasi tidak menampilkan angka itu sebagai kondisi baik,
// melainkan "Data belum cukup".

export interface ScoreSummary {
  hasEnoughData: boolean;
  scoreText: string;
  headline: string;
  detail: string;
}

/** Sama dengan classifyScore() di walkability.service.ts. */
export function classifyScore(score: number): string {
  if (score >= 80) return 'Sangat Layak';
  if (score >= 60) return 'Layak';
  if (score >= 40) return 'Cukup';
  if (score >= 20) return 'Kurang Layak';
  return 'Tidak Layak';
}

export function summarizeScore(
  score: number,
  verifiedReportCount: number,
  label?: string,
): ScoreSummary {
  if (verifiedReportCount <= 0) {
    return {
      hasEnoughData: false,
      scoreText: '-',
      headline: 'Data belum cukup',
      detail:
        'Belum ada laporan terverifikasi di radius ini. Skor tidak ditampilkan agar tidak dianggap kondisi baik.',
    };
  }
  return {
    hasEnoughData: true,
    scoreText: String(Math.round(score)),
    headline: label ?? classifyScore(score),
    detail: `Dihitung dari ${verifiedReportCount} laporan terverifikasi, cuaca, dan kualitas udara.`,
  };
}

export function describeAqi(aqi: number): string {
  // Pita European AQI.
  if (aqi < 20) return 'Baik';
  if (aqi < 40) return 'Cukup';
  if (aqi < 60) return 'Sedang';
  if (aqi < 80) return 'Buruk';
  if (aqi < 100) return 'Sangat buruk';
  return 'Ekstrem';
}

export interface EnvironmentItem {
  label: string;
  value: string;
}

export interface EnvironmentSummary {
  available: boolean;
  items: EnvironmentItem[];
  note: string | null;
}

export function summarizeEnvironment(environment: EnvironmentalConditions): EnvironmentSummary {
  if (environment.is_fallback) {
    return {
      available: false,
      items: [],
      note: 'Data cuaca dan kualitas udara tidak tersedia saat ini. Kondisi trotoar tetap dapat dibaca.',
    };
  }
  const items: EnvironmentItem[] = [];
  if (environment.temperature_c !== null) {
    items.push({ label: 'Suhu', value: `${formatNumber(environment.temperature_c, 1)}°C` });
  }
  if (environment.rain_mm !== null) {
    items.push({
      label: 'Hujan',
      value: environment.rain_mm > 0 ? `${formatNumber(environment.rain_mm, 1)} mm` : 'Tidak hujan',
    });
  }
  if (environment.european_aqi !== null) {
    items.push({
      label: 'Kualitas udara',
      value: `AQI ${Math.round(environment.european_aqi)} (${describeAqi(environment.european_aqi)})`,
    });
  }
  if (environment.pm2_5 !== null) {
    items.push({ label: 'PM2.5', value: `${formatNumber(environment.pm2_5, 1)} µg/m³` });
  }
  return {
    available: items.length > 0,
    items,
    note: items.length < 4 ? 'Sebagian data lingkungan tidak tersedia.' : null,
  };
}
