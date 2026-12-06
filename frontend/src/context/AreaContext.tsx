import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_CENTER, DEFAULT_RADIUS_M } from '../config/env';
import type { Coordinates } from '../utils/geo';

// Titik dan radius area yang sedang diperiksa, dipakai bersama oleh tab Peta,
// Ringkasan, dan Tujuan agar ketiganya membahas area yang sama.

export type AreaSource = 'default' | 'gps' | 'map';

interface AreaContextValue {
  center: Coordinates;
  radius: number;
  source: AreaSource;
  sourceLabel: string;
  setCenter: (center: Coordinates, source: AreaSource) => void;
  setRadius: (radius: number) => void;
  resetToDefault: () => void;
}

const SOURCE_LABELS: Record<AreaSource, string> = {
  default: `Titik awal: ${DEFAULT_CENTER.label}`,
  gps: 'Lokasi kamu saat ini',
  map: 'Titik pilihan di peta',
};

const AreaContext = createContext<AreaContextValue | null>(null);

export function AreaProvider({ children }: { children: ReactNode }) {
  const [center, setCenterState] = useState<Coordinates>({
    latitude: DEFAULT_CENTER.latitude,
    longitude: DEFAULT_CENTER.longitude,
  });
  const [source, setSource] = useState<AreaSource>('default');
  const [radius, setRadius] = useState<number>(DEFAULT_RADIUS_M);

  const setCenter = useCallback((next: Coordinates, nextSource: AreaSource) => {
    setCenterState(next);
    setSource(nextSource);
  }, []);

  const resetToDefault = useCallback(() => {
    setCenterState({ latitude: DEFAULT_CENTER.latitude, longitude: DEFAULT_CENTER.longitude });
    setSource('default');
  }, []);

  const value = useMemo(
    () => ({
      center,
      radius,
      source,
      sourceLabel: SOURCE_LABELS[source],
      setCenter,
      setRadius,
      resetToDefault,
    }),
    [center, radius, source, setCenter, resetToDefault],
  );

  return <AreaContext.Provider value={value}>{children}</AreaContext.Provider>;
}

export function useArea(): AreaContextValue {
  const context = useContext(AreaContext);
  if (!context) throw new Error('useArea harus dipakai di dalam AreaProvider');
  return context;
}
