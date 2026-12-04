import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useRemoteData } from '../src/hooks/useRemoteData';
import { ApiError } from '../src/services/ApiService';

type Props = { loader: () => Promise<string>; dataKey: string };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function setup(initialProps: Props) {
  return renderHook((props: Props) => useRemoteData(props.loader, props.dataKey), { initialProps });
}

describe('useRemoteData', () => {
  it('memuat data untuk kunci awal', async () => {
    const { result } = await setup({ loader: async () => 'area-A', dataKey: 'A' });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe('area-A');
    expect(result.current.error).toBeNull();
  });

  it('mengosongkan data lama saat kunci berganti (data area lain tidak ikut tampil)', async () => {
    const next = deferred<string>();
    const { result, rerender } = await setup({ loader: async () => 'area-A', dataKey: 'A' });
    await waitFor(() => expect(result.current.data).toBe('area-A'));

    await rerender({ loader: () => next.promise, dataKey: 'B' });
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();

    await act(async () => next.resolve('area-B'));
    expect(result.current.data).toBe('area-B');
  });

  it('mengabaikan hasil lama yang datang terlambat', async () => {
    const slowA = deferred<string>();
    const { result, rerender } = await setup({ loader: () => slowA.promise, dataKey: 'A' });

    await rerender({ loader: async () => 'area-B', dataKey: 'B' });
    await waitFor(() => expect(result.current.data).toBe('area-B'));

    await act(async () => slowA.resolve('area-A-terlambat'));
    expect(result.current.data).toBe('area-B');
  });

  it('mengubah error menjadi ApiError dan reload mencoba lagi', async () => {
    let attempt = 0;
    const loader = async () => {
      attempt += 1;
      if (attempt === 1) throw new ApiError(0, 'NETWORK_ERROR');
      return 'pulih';
    };
    const { result } = await setup({ loader, dataKey: 'A' });
    await waitFor(() => expect(result.current.error?.code).toBe('NETWORK_ERROR'));
    expect(result.current.data).toBeNull();

    await act(async () => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe('pulih'));
    expect(result.current.error).toBeNull();
  });

  it('refresh yang gagal mempertahankan data dan menampilkan error', async () => {
    let fail = false;
    const loader = async () => {
      if (fail) throw new ApiError(429, 'TOO_MANY_REQUESTS');
      return 'data-lama';
    };
    const { result } = await setup({ loader, dataKey: 'A' });
    await waitFor(() => expect(result.current.data).toBe('data-lama'));

    fail = true;
    await act(async () => result.current.refresh());
    expect(result.current.data).toBe('data-lama');
    expect(result.current.error?.code).toBe('TOO_MANY_REQUESTS');
    expect(result.current.refreshing).toBe(false);
  });

  it('setData memperbarui data setelah aksi (misalnya hasil validasi)', async () => {
    const { result } = await setup({ loader: async () => 'pending', dataKey: 'A' });
    await waitFor(() => expect(result.current.data).toBe('pending'));
    await act(async () => result.current.setData('verified'));
    expect(result.current.data).toBe('verified');
  });
});
