import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { BORDER, COLORS, RADIUS, hardShadow } from '../theme/colors';
import type { IconName } from '../utils/labels';

interface IconButtonProps {
  icon: IconName;
  /** Wajib: tombol tanpa teks harus punya label untuk pembaca layar. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  loading?: boolean;
  testID?: string;
}

/** Tombol ikon persegi 48 dp di samping kolom pencarian (amber, garis tinta, bayangan tegas). */
export default function IconButton({
  icon,
  accessibilityLabel,
  accessibilityHint,
  onPress,
  loading = false,
  testID,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy: loading, disabled: loading }}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      testID={testID}
    >
      {loading ? <ActivityIndicator color={COLORS.ink} /> : <Ionicons name={icon} size={22} color={COLORS.ink} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(2),
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
});
