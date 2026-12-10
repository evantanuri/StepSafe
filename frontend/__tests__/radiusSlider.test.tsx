import { fireEvent, render, screen } from '@testing-library/react-native';
import RadiusSlider, { RADIUS_STEP_DP, stopIndexFromOffset } from '../src/components/RadiusSlider';

const OPTIONS = [250, 500, 1000, 2000] as const;

// Event sentuh minimal yang dibutuhkan PanResponder.
function touch(locationY: number) {
  const now = Date.now();
  const touchBank = [
    {
      touchActive: true,
      startPageX: 0,
      startPageY: locationY,
      startTimeStamp: now,
      currentPageX: 0,
      currentPageY: locationY,
      currentTimeStamp: now,
      previousPageX: 0,
      previousPageY: locationY,
      previousTimeStamp: now,
    },
  ];
  return {
    nativeEvent: { locationY, pageY: locationY, touches: [], changedTouches: [] },
    touchHistory: { touchBank, numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: now },
  };
}

describe('stopIndexFromOffset', () => {
  it('memilih titik henti terdekat dan tidak keluar dari trek', () => {
    expect(stopIndexFromOffset(-30, 4)).toBe(0);
    expect(stopIndexFromOffset(RADIUS_STEP_DP * 0.4, 4)).toBe(0);
    expect(stopIndexFromOffset(RADIUS_STEP_DP * 0.6, 4)).toBe(1);
    expect(stopIndexFromOffset(RADIUS_STEP_DP * 9, 4)).toBe(3);
  });
});

describe('RadiusSlider', () => {
  it('nilai terbesar ada di atas dan nilai aktif ditampilkan', async () => {
    await render(<RadiusSlider value={500} options={OPTIONS} onChange={jest.fn()} />);
    expect(screen.getByLabelText('Radius area')).toHaveProp('accessibilityValue', { text: '500 m' });
    expect(screen.getAllByText('500 m').length).toBeGreaterThan(0);
  });

  it('pembaca layar: naik memperbesar radius, turun memperkecil', async () => {
    const onChange = jest.fn();
    await render(<RadiusSlider value={500} options={OPTIONS} onChange={onChange} />);
    const track = screen.getByTestId('radius-slider-track');
    await fireEvent(track, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(onChange).toHaveBeenLastCalledWith(1000);
    await fireEvent(track, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(onChange).toHaveBeenLastCalledWith(250);
  });

  it('tidak melewati batas atas', async () => {
    const onChange = jest.fn();
    await render(<RadiusSlider value={2000} options={OPTIONS} onChange={onChange} />);
    await fireEvent(screen.getByTestId('radius-slider-track'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('menggeser hanya mengubah pratinjau; radius dikirim saat jari dilepas', async () => {
    const onChange = jest.fn();
    await render(<RadiusSlider value={500} options={OPTIONS} onChange={onChange} />);
    const track = screen.getByTestId('radius-slider-track');
    // Titik henti paling atas (2 km) berada di locationY = setengah tinggi jempol.
    await fireEvent(track, 'responderGrant', touch(14));
    await fireEvent(track, 'responderMove', touch(14));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getAllByText('2 km').length).toBe(2);
    await fireEvent(track, 'responderRelease', touch(14));
    expect(onChange).toHaveBeenCalledWith(2000);
  });
});
