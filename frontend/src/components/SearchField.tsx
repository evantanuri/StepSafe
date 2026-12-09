import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';
import { BORDER, COLORS, RADIUS } from '../theme/colors';
import { FONT } from '../theme/typography';

interface SearchFieldProps {
  /** Teks saat belum ada pilihan, misalnya "Cari lokasi". */
  placeholder: string;
  /** Nama tempat yang sudah dipilih; jika ada, ditampilkan tebal menggantikan placeholder. */
  value?: string | null;
  onPress: () => void;
  accessibilityHint?: string;
  testID?: string;
}

/**
 * Kolom pencarian yang membuka layar Cari Lokasi. Bentuknya sama dengan kolom
 * isian agar terbaca sebagai pencarian, tetapi pengetikan terjadi di layar pencarian.
 */
export default function SearchField({ placeholder, value, onPress, accessibilityHint, testID }: SearchFieldProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="search"
      accessibilityLabel={value ? `${placeholder}: ${value}` : placeholder}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      testID={testID}
    >
      <Ionicons name="search" size={20} color={COLORS.muted} />
      <Text style={[styles.text, value ? styles.filled : null]} numberOfLines={1}>
        {value || placeholder}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.card,
  },
  pressed: { opacity: 0.7 },
  text: { flex: 1, fontSize: 15, fontFamily: FONT.regular, color: COLORS.placeholder },
  filled: { fontFamily: FONT.semibold, color: COLORS.text },
});
