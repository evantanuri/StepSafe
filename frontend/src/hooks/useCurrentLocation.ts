import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import type { Coordinates } from '../utils/geo';

export type LocationStatus = 'idle' | 'locating' | 'ready' | 'denied' | 'unavailable';

const LOCATION_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('LOCATION_TIMEOUT')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Izin lokasi hanya diminta saat pengguna menekan tombol lokasi atau membuka
 * form laporan. Jika ditolak, pengguna tetap bisa memilih titik secara manual.
 */
export function useCurrentLocation() {
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const locate = useCallback(async (): Promise<Coordinates | null> => {
    setStatus('locating');
    setMessage(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setStatus('denied');
        setMessage('Izin lokasi tidak diberikan. Kamu tetap bisa memilih titik secara manual.');
        return null;
      }
      const lastKnown = await Location.getLastKnownPositionAsync({
        maxAge: 60_000,
        requiredAccuracy: 200,
      });
      const position =
        lastKnown ??
        (await withTimeout(
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          LOCATION_TIMEOUT_MS,
        ));
      const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setCoords(next);
      setStatus('ready');
      return next;
    } catch {
      setStatus('unavailable');
      setMessage('Lokasi belum bisa didapat. Pastikan GPS aktif, atau pilih titik secara manual.');
      return null;
    }
  }, []);

  return { status, coords, message, locate };
}
