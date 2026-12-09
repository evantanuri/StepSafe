import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import BottomSheet from '../src/components/BottomSheet';
import { sheetSnapPoints } from '../src/utils/layout';

describe('sheetSnapPoints (lembar daftar di tab Peta)', () => {
  it('urut dari layar penuh, posisi awal, lalu rendah', () => {
    const [full, mid, low] = sheetSnapPoints(700, 844);
    expect(full).toBe(0);
    expect(mid).toBeGreaterThan(full);
    expect(low).toBeGreaterThanOrEqual(mid);
    expect(700 - low).toBeGreaterThanOrEqual(140);
  });

  it('tetap valid di layar pendek', () => {
    const [full, mid, low] = sheetSnapPoints(400, 568);
    expect(full).toBe(0);
    expect(mid).toBeLessThanOrEqual(200);
    expect(low).toBeGreaterThanOrEqual(mid);
  });
});

describe('BottomSheet', () => {
  it('pegangan ketuk membuka layar penuh dan kembali ke posisi awal', async () => {
    const onIndexChange = jest.fn();
    const { rerender } = await render(
      <BottomSheet snapPoints={[0, 300, 500]} index={1} onIndexChange={onIndexChange} handleLabel="Pegangan" testID="sheet">
        <Text>Isi</Text>
      </BottomSheet>,
    );
    expect(screen.getByText('Isi')).toBeOnTheScreen();
    await act(() => screen.getByTestId('sheet-handle').props.onAccessibilityTap());
    expect(onIndexChange).toHaveBeenLastCalledWith(0);

    await rerender(
      <BottomSheet snapPoints={[0, 300, 500]} index={0} onIndexChange={onIndexChange} handleLabel="Pegangan" testID="sheet">
        <Text>Isi</Text>
      </BottomSheet>,
    );
    await act(() => screen.getByTestId('sheet-handle').props.onAccessibilityTap());
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });
});
