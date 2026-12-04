import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, toApiError } from '../services/ApiService';

interface RemoteState<T> {
  /** Kunci permintaan yang menghasilkan state ini. */
  key: string | null;
  data: T | null;
  error: ApiError | null;
}

/**
 * Memuat data jarak jauh untuk sebuah kunci (misalnya titik dan radius area).
 * - Kunci berubah atau reload: data lama dikosongkan agar data area sebelumnya
 *   tidak tampil seolah milik area baru. Status loading diturunkan dari kunci,
 *   bukan di-set di dalam effect.
 * - Tarik untuk refresh: data lama dipertahankan saat permintaan gagal.
 * - Hasil permintaan lama yang datang terlambat diabaikan.
 * Fallback ke salinan tersimpan untuk kunci yang sama ditangani fetchWithCache.
 */
export function useRemoteData<T>(loader: () => Promise<T>, key: string) {
  const [state, setState] = useState<RemoteState<T>>({ key: null, data: null, error: null });
  const [reloadCount, setReloadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const loaderRef = useRef(loader);
  const requestKey = `${key}#${reloadCount}`;

  // Selalu pakai loader dari render terbaru (dideklarasikan sebelum effect pemuat).
  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    let active = true;
    loaderRef.current().then(
      (data) => {
        if (active) setState({ key: requestKey, data, error: null });
      },
      (caught: unknown) => {
        if (active) setState({ key: requestKey, data: null, error: toApiError(caught) });
      },
    );
    return () => {
      active = false;
    };
  }, [requestKey]);

  const loading = state.key !== requestKey;

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await loaderRef.current();
      setState((prev) => (prev.key === requestKey ? { key: requestKey, data, error: null } : prev));
    } catch (caught) {
      setState((prev) =>
        prev.key === requestKey ? { ...prev, error: toApiError(caught) } : prev,
      );
    } finally {
      setRefreshing(false);
    }
  }, [requestKey]);

  const setData = useCallback(
    (data: T) => setState((prev) => ({ ...prev, data, error: null })),
    [],
  );

  return {
    data: loading ? null : state.data,
    error: loading ? null : state.error,
    loading,
    refreshing,
    reload,
    refresh,
    setData,
  };
}
