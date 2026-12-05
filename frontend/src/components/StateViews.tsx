import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { COLORS, SPACING } from '../theme/colors';
import type { IconName } from '../utils/labels';
import AppButton from './AppButton';
import { FONT } from '../theme/typography';

// Tampilan standar untuk keadaan loading, error, dan data kosong.

export function LoadingView({ message = 'Memuat data...' }: { message?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={COLORS.ink} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

interface ErrorViewProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorView({ title = 'Data belum dapat dimuat', message, onRetry }: ErrorViewProps) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={44} color={COLORS.danger} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? <AppButton title="Coba lagi" icon="refresh" onPress={onRetry} variant="outline" /> : null}
    </View>
  );
}

interface EmptyViewProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyView({ icon = 'leaf-outline', title, message, actionLabel, onAction }: EmptyViewProps) {
  return (
    <View style={styles.center}>
      <Ionicons name={icon} size={40} color={COLORS.muted} />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} variant="outline" compact />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
  },
  title: { fontSize: 16, fontFamily: FONT.bold, color: COLORS.text, textAlign: 'center' },
  message: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted, textAlign: 'center', marginBottom: SPACING.sm },
});
