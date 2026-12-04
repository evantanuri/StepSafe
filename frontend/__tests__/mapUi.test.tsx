import { render, screen } from '@testing-library/react-native';
import MapLegend from '../src/components/MapLegend';
import { PIN_STYLES, legendKindsFor, pinKindFor, type PinKind } from '../src/utils/labels';
import { mapHeightFor } from '../src/utils/layout';

/** Hue (0-360) dari warna hex, sama seperti Color.colorToHSV di Android. */
function hueOf(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  if (delta === 0) return 0;
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return (hue * 60 + 360) % 360;
}

describe('warna pin peta', () => {
  it('setiap jenis pin punya hue berjarak minimal 25 derajat (Android hanya memakai hue)', () => {
    const kinds = Object.keys(PIN_STYLES) as PinKind[];
    for (let i = 0; i < kinds.length; i += 1) {
      for (let j = i + 1; j < kinds.length; j += 1) {
        const diff = Math.abs(hueOf(PIN_STYLES[kinds[i]].color) - hueOf(PIN_STYLES[kinds[j]].color));
        const circular = Math.min(diff, 360 - diff);
        expect({ pair: `${kinds[i]}-${kinds[j]}`, ok: circular >= 25 }).toEqual({
          pair: `${kinds[i]}-${kinds[j]}`,
          ok: true,
        });
      }
    }
  });

  it('memetakan laporan ke jenis pin', () => {
    expect(pinKindFor('no_ramp', 'verified')).toBe('verified');
    expect(pinKindFor('no_ramp', 'pending')).toBe('pending');
    expect(pinKindFor('good_condition', 'verified')).toBe('good');
    expect(pinKindFor('good_condition', 'pending')).toBe('good');
    expect(pinKindFor('good_condition', 'expired')).toBe('expired');
    expect(pinKindFor('flooding', 'resolved')).toBe('resolved');
  });

  it('legenda hanya memuat jenis pin yang tampil, ditambah titik area, sesuai urutan', () => {
    expect(legendKindsFor([])).toEqual(['center']);
    expect(
      legendKindsFor([
        { category: 'good_condition', status: 'verified' },
        { category: 'no_ramp', status: 'pending' },
        { category: 'no_ramp', status: 'verified' },
        { category: 'no_ramp', status: 'pending' },
      ]),
    ).toEqual(['center', 'verified', 'pending', 'good']);
  });

  it('komponen legenda menampilkan label setiap jenis', async () => {
    await render(<MapLegend kinds={['center', 'verified', 'good']} />);
    expect(screen.getByText('Titik area')).toBeOnTheScreen();
    expect(screen.getByText('Hambatan terverifikasi')).toBeOnTheScreen();
    expect(screen.getByText('Kondisi baik')).toBeOnTheScreen();
    expect(screen.queryByText('Ditolak')).toBeNull();
  });
});

describe('mapHeightFor', () => {
  it('ringkas: sekitar sepertiga layar, dibatasi 220 sampai 340', () => {
    expect(mapHeightFor(600, false)).toBe(220);
    expect(mapHeightFor(800, false)).toBe(272);
    expect(mapHeightFor(1200, false)).toBe(340);
  });

  it('diperbesar: sekitar 62% layar, dibatasi 360 sampai 640', () => {
    expect(mapHeightFor(500, true)).toBe(360);
    expect(mapHeightFor(800, true)).toBe(496);
    expect(mapHeightFor(1200, true)).toBe(640);
  });
});
