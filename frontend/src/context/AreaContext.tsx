import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_CENTER, DEFAULT_RADIUS_M } from '../config/env';
import type { Coordinates } from '../utils/geo';

// Titik dan radius area yang sedang diperiksa, dipakai bersama oleh tab Peta,
// Ringkasan, dan Tujuan agar ketiganya membahas area yang sama.

export type AreaSource = 'default' | 'gps' | 'map' | 'search';

interface AreaContextValue {
  center: Coordinates;
  radius: number;
  source: AreaSource;
  /** Kalimat lengkap untuk keterangan pin, misalnya "Titik awal: Kampus ITB Ganesha". */
  sourceLabel: string;
  /** Nama titik untuk kalimat seperti "Jarak dari ..." atau "Asal: ...". */
  pointLabel: string;
  /** placeName wajib diisi untuk source "search" (nama tempat hasil pencarian). */
  setCenter: (center: Coordinates, source: AreaSource, placeName?: string) => void;
  setRadius: (radius: number) => void;
  resetToDefault: () => void;
}

function pointLabelFor(source: AreaSource, placeName: string | null): string {
  if (source === 'gps') return 'lokasi kamu saat ini';
  if (source === 'map') return 'titik pilihan di peta';
  if (source === 'search' && placeName) return placeName;
  return DEFAULT_CENTER.label;
}

function sourceLabelFor(source: AreaSource, placeName: string | null): string {
  if (source === 'gps') return 'Lokasi kamu saat ini';
  if (source === 'map') return 'Titik pilihan di peta';
  if (source === 'search' && placeName) return `Hasil pencarian: ${placeName}`;
  return `Titik awal: ${DEFAULT_CENTER.label}`;
}

const AreaContext = createContext<AreaContextValue | null>(null);

export function AreaProvider({ children }: { children: ReactNode }) {
  const [center, setCenterState] = useState<Coordinates>({
    latitude: DEFAULT_CENTER.latitude,
    longitude: DEFAULT_CENTER.longitude,
  });
  const [source, setSource] = useState<AreaSource>('default');
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [radius, setRadius] = useState<number>(DEFAULT_RADIUS_M);

  const setCenter = useCallback((next: Coordinates, nextSource: AreaSource, nextPlaceName?: string) => {
    setCenterState(next);
    setSource(nextSource);
    setPlaceName(nextSource === 'search' ? (nextPlaceName ?? null) : null);
  }, []);

  const resetToDefault = useCallback(() => {
    setCenterState({ latitude: DEFAULT_CENTER.latitude, longitude: DEFAULT_CENTER.longitude });
    setSource('default');
    setPlaceName(null);
  }, []);

  const value = useMemo(
    () => ({
      center,
      radius,
      source,
      sourceLabel: sourceLabelFor(source, placeName),
      pointLabel: pointLabelFor(source, placeName),
      setCenter,
      setRadius,
      resetToDefault,
    }),
    [center, radius, source, placeName, setCenter, resetToDefault],
  );

  return <AreaContext.Provider value={value}>{children}</AreaContext.Provider>;
}

export function useArea(): AreaContextValue {
  const context = useContext(AreaContext);
  if (!context) throw new Error('useArea harus dipakai di dalam AreaProvider');
  return context;
}
