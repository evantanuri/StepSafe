import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { BRUTAL_CARD, COLORS, SPACING } from '../theme/colors';
import { FONT } from '../theme/typography';

interface CardProps {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  right?: ReactNode;
}

export default function Card({ title, subtitle, children, style, right }: CardProps) {
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...BRUTAL_CARD,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: SPACING.sm },
  headerText: { flex: 1 },
  title: { fontSize: 17, fontFamily: FONT.extrabold, color: COLORS.text },
  subtitle: { marginTop: 2, fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted },
});
