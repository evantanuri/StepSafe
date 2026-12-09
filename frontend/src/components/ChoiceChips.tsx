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
}

/** Pilihan tunggal berbentuk chip; alternatif yang dapat diakses untuk dropdown. */
export default function ChoiceChips<T extends string | number>({
  options,
  selected,
  onSelect,
  disabled = false,
  accessibilityLabel,
  testIDPrefix,
}: ChoiceChipsProps<T>) {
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
              active && styles.chipActive,
              (pressed || disabled) && styles.dim,
            ]}
          >
            {option.icon ? (
              <Ionicons name={option.icon} size={16} color={COLORS.ink} />
            ) : null}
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
  dim: { opacity: 0.6 },
  text: { fontSize: 14, color: COLORS.ink, fontFamily: FONT.semibold },
  textActive: { color: COLORS.onPrimary, fontFamily: FONT.extrabold },
});
