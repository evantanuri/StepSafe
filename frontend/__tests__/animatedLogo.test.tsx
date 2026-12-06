import { AccessibilityInfo, Animated } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import AnimatedLogo from '../src/components/brand/AnimatedLogo';
import {
  HOP_CYCLE_MS,
  HOP_TIMING,
  LOGO_CELLS,
  LOGO_SIZE,
  PAINT_ORDER,
  blockShape,
} from '../src/components/brand/logoGeometry';

describe('geometri logo', () => {
  it('terdiri dari 9 balok unik yang membentuk jalur S bersambung', () => {
    expect(LOGO_CELLS).toHaveLength(9);
    expect(new Set(LOGO_CELLS.map((c) => c.join(','))).size).toBe(9);
    for (let k = 1; k < LOGO_CELLS.length; k++) {
      const [ai, aj] = LOGO_CELLS[k - 1];
      const [bi, bj] = LOGO_CELLS[k];
      expect(Math.abs(ai - bi) + Math.abs(aj - bj)).toBe(1);
    }
  });

  it('urutan gambar sama dengan mockup Figma (belakang ke depan)', () => {
    expect(PAINT_ORDER).toEqual([1, 2, 0, 3, 4, 5, 8, 6, 7]);
  });

  it('ukuran logo dan balok sesuai grid isometrik', () => {
    expect(LOGO_SIZE.width).toBeCloseTo(5.1962, 3);
    expect(LOGO_SIZE.height).toBeCloseTo(4.733, 3);
    LOGO_CELLS.forEach((_, i) => {
      const shape = blockShape(i);
      expect(shape.studs).toHaveLength(16);
      expect(shape.x).toBeGreaterThanOrEqual(-1e-9);
      expect(shape.x + shape.width).toBeLessThanOrEqual(LOGO_SIZE.width + 1e-9);
      expect(shape.y + shape.height).toBeLessThanOrEqual(LOGO_SIZE.height + 1e-9);
    });
  });

  it('satu siklus lompatan 2,06 detik seperti timeline Figma', () => {
    expect(HOP_CYCLE_MS).toBe(2060);
    expect(HOP_TIMING.staggerMs).toBe(150);
  });
});

describe('AnimatedLogo', () => {
  afterEach(() => jest.restoreAllMocks());

  it('merender 9 balok dengan label aksesibilitas', async () => {
    await render(<AnimatedLogo width={220} animated={false} />);
    expect(screen.getByLabelText('Logo StepSafe')).toBeTruthy();
    for (let n = 1; n <= 9; n++) {
      expect(screen.getByTestId(`logo-block-${n}`)).toBeTruthy();
    }
  });

  it('menjalankan loop lompatan saat animasi aktif', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const start = jest.fn();
    const stop = jest.fn();
    const loop = jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });
    const stagger = jest.spyOn(Animated, 'stagger');

    const { unmount } = await render(<AnimatedLogo width={220} />);
    expect(loop).toHaveBeenCalledTimes(1);
    expect(stagger).toHaveBeenCalledWith(150, expect.any(Array));
    expect(stagger.mock.calls[0][1]).toHaveLength(9);
    expect(start).toHaveBeenCalled();
    await unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('tidak beranimasi jika "Kurangi gerakan" aktif', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const start = jest.fn();
    const stop = jest.fn();
    jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });

    await render(<AnimatedLogo width={220} />);
    // Loop awal dihentikan setelah preferensi terbaca.
    expect(stop).toHaveBeenCalled();
  });
});
