import { act, renderHook } from '@testing-library/react-native';
import { HOP_CYCLE_MS } from '../src/components/brand/logoGeometry';
import { useMinimumDuration } from '../src/hooks/useMinimumDuration';

describe('useMinimumDuration (durasi minimum splash)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('baru selesai setelah 2 siklus animasi logo', async () => {
    const { result } = await renderHook(() => useMinimumDuration(2 * HOP_CYCLE_MS));
    expect(result.current).toBe(false);
    await act(() => jest.advanceTimersByTime(2 * HOP_CYCLE_MS - 1));
    expect(result.current).toBe(false);
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it('langsung selesai jika durasi 0', async () => {
    const { result } = await renderHook(() => useMinimumDuration(0));
    expect(result.current).toBe(true);
  });
});
