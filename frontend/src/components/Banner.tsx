import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, SPACING, hardShadow } from '../theme/colors';
import type { IconName } from '../utils/labels';
import { FONT } from '../theme/typography';

type Tone = 'info' | 'warning' | 'error' | 'success';

const TONES: Record<Tone, { color: string; background: string; icon: IconName }> = {
  info: { color: COLORS.info, background: COLORS.infoSoft, icon: 'information-circle-outline' },
  warning: { color: COLORS.warning, background: COLORS.warningSoft, icon: 'warning-outline' },
  error: { color: COLORS.danger, background: COLORS.dangerSoft, icon: 'alert-circle-outline' },
  success: { color: COLORS.success, background: COLORS.successSoft, icon: 'checkmark-circle-outline' },
};

interface BannerProps {
  tone?: Tone;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

export default function Banner({ tone = 'info', message, actionLabel, onAction, testID }: BannerProps) {
  const style = TONES[tone];
  return (
    <View
      testID={testID}
      style={[styles.banner, { backgroundColor: style.background }]}
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
    >
      <Ionicons name={style.icon} size={20} color={tone === 'error' ? COLORS.danger : COLORS.ink} />
      <Text style={styles.text}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          hitSlop={12}
          style={styles.action}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    marginBottom: SPACING.md,
    ...hardShadow(2),
  },
  text: { flex: 1, color: COLORS.ink, fontSize: 14, fontFamily: FONT.regular, lineHeight: 20 },
  action: { minHeight: 32, justifyContent: 'center' },
  actionText: { color: COLORS.ink, fontSize: 14, fontFamily: FONT.bold, textDecorationLine: 'underline' },
});
