import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import ChoiceChips, { MultiChoiceChips } from '../src/components/ChoiceChips';
import { COLORS } from '../src/theme/colors';

const OPTIONS = [
  { value: 'a', label: 'Permukaan rusak' },
  { value: 'b', label: 'Jalur terhalang' },
];

function textStyle(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style);
}

describe('ChoiceChips', () => {
  // Chip terpilih tidak boleh melebar; jika melebar, chip lain berpindah baris.
  it('huruf chip terpilih sama tebal dan sama besar dengan chip lain', async () => {
    await render(<ChoiceChips options={OPTIONS} selected="a" onSelect={jest.fn()} accessibilityLabel="Kategori" />);
    const active = textStyle('Permukaan rusak');
    const idle = textStyle('Jalur terhalang');
    expect(active.fontFamily).toBe(idle.fontFamily);
    expect(active.fontSize).toBe(idle.fontSize);
  });

  it('berlaku juga untuk pilihan jamak', async () => {
    await render(
      <MultiChoiceChips options={OPTIONS} selected={['b']} onToggle={jest.fn()} accessibilityLabel="Fasilitas" />,
    );
    expect(textStyle('Jalur terhalang').fontFamily).toBe(textStyle('Permukaan rusak').fontFamily);
  });

  it('nada success (Kondisi baik) berwarna hijau, berbeda dari chip hambatan', async () => {
    await render(
      <ChoiceChips
        options={[{ value: 'good', label: 'Kondisi baik' }]}
        selected="good"
        onSelect={jest.fn()}
        accessibilityLabel="Kondisi baik"
        testIDPrefix="cat"
        tone="success"
      />,
    );
    const chip = screen.getByTestId('cat-good');
    expect(StyleSheet.flatten(chip.props.style).backgroundColor).toBe(COLORS.success);
    expect(textStyle('Kondisi baik').color).toBe(COLORS.card);
  });
});
