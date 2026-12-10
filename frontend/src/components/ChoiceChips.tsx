import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, hardShadow } from '../theme/colors';
import type { IconName } from '../utils/labels';
import { FONT } from '../theme/typography';

export interface ChipOption<T extends string | number> {
  value: T;
  label: string;
  icon?: IconName;
}

interface ChoiceChipsProps<T extends string | number> {
  options: ChipOption<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
  disabled?: boolean;
  accessibilityLabel: string;
  testIDPrefix?: string;
  /** "success" untuk pilihan bermakna positif, misalnya kategori Kondisi baik. */
  tone?: 'default' | 'success';
}

/** Pilihan tunggal berbentuk chip; alternatif yang dapat diakses untuk dropdown. */
export default function ChoiceChips<T extends string | number>({
  options,
  selected,
  onSelect,
  disabled = false,
  accessibilityLabel,
  testIDPrefix,
  tone = 'default',
}: ChoiceChipsProps<T>) {
  const success = tone === 'success';
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const active = option.value === selected;
        return (
          <Pressable
            key={String(option.value)}
            testID={testIDPrefix ? `${testIDPrefix}-${option.value}` : undefined}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active, checked: active, disabled }}
            disabled={disabled}
            onPress={() => onSelect(option.value)}
            style={({ pressed }) => [
              styles.chip,
              success && styles.chipSuccess,
              active && (success ? styles.chipSuccessActive : styles.chipActive),
              (pressed || disabled) && styles.dim,
            ]}
          >
            {option.icon ? (
              <Ionicons name={option.icon} size={16} color={success && active ? COLORS.card : COLORS.ink} />
            ) : null}
            <Text style={[styles.text, active && (success ? styles.textSuccessActive : styles.textActive)]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

interface MultiChoiceChipsProps<T extends string | number> {
  options: ChipOption<T>[];
  selected: T[];
  onToggle: (value: T) => void;
  accessibilityLabel: string;
  testIDPrefix?: string;
}

/** Pilihan jamak berbentuk chip (misalnya filter fasilitas). */
export function MultiChoiceChips<T extends string | number>({
  options,
  selected,
  onToggle,
  accessibilityLabel,
  testIDPrefix,
}: MultiChoiceChipsProps<T>) {
  return (
    <View style={styles.row} accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const active = selected.includes(option.value);
        return (
          <Pressable
            key={String(option.value)}
            testID={testIDPrefix ? `${testIDPrefix}-${option.value}` : undefined}
            accessibilityRole="checkbox"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: active }}
            onPress={() => onToggle(option.value)}
            style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.dim]}
          >
            <Text style={[styles.text, active && styles.textActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.card,
  },
  chipActive: { backgroundColor: COLORS.primary, ...hardShadow(2) },
  chipSuccess: { backgroundColor: COLORS.successSoft },
  chipSuccessActive: { backgroundColor: COLORS.success, ...hardShadow(2) },
  dim: { opacity: 0.6 },
  // Ketebalan huruf sama di kedua keadaan: huruf yang menebal saat dipilih membuat chip
  // melebar dan chip lain berpindah baris. Keadaan terpilih ditandai warna dan bayangan.
  text: { fontSize: 14, color: COLORS.ink, fontFamily: FONT.bold },
  textActive: { color: COLORS.onPrimary },
  textSuccessActive: { color: COLORS.card },
});
