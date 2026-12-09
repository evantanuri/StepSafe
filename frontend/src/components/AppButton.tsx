import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, hardShadow } from '../theme/colors';
import type { IconName } from '../utils/labels';
import { FONT } from '../theme/typography';

type Variant = 'primary' | 'outline' | 'danger' | 'ghost';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  accessibilityHint?: string;
  testID?: string;
  compact?: boolean;
}

const TEXT_COLORS: Record<Variant, string> = {
  primary: COLORS.onPrimary,
  outline: COLORS.ink,
  danger: COLORS.onDanger,
  ghost: COLORS.primaryDeep,
};

// Port TypeScript dari components/Button.js KatalogKu, ditambah status loading.
// Gaya neo-brutalist: garis tinta 2 px dan bayangan tegas yang "ditekan" saat disentuh.
export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  accessibilityHint,
  testID,
  compact = false,
}: AppButtonProps) {
  const inactive = disabled || loading;
  const textColor = TEXT_COLORS[variant];
  const brutal = variant !== 'ghost';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        styles[variant],
        brutal && styles.brutal,
        brutal && pressed && !inactive && styles.pressed,
        inactive && styles.dim,
        !brutal && pressed && styles.dim,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : icon ? (
          <Ionicons name={icon} size={20} color={textColor} />
        ) : null}
        <Text style={[styles.text, { color: textColor }, variant === 'ghost' && styles.link]}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { paddingVertical: 8, paddingHorizontal: 14 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: { backgroundColor: COLORS.primary },
  danger: { backgroundColor: COLORS.danger },
  outline: { backgroundColor: COLORS.card },
  ghost: { backgroundColor: 'transparent' },
  brutal: { borderWidth: BORDER, borderColor: COLORS.ink, ...hardShadow(4) },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], ...hardShadow(2) },
  dim: { opacity: 0.55 },
  link: { textDecorationLine: 'underline' },
  text: { fontSize: 16, lineHeight: 20, fontFamily: FONT.bold },
});
