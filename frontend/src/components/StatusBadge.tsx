import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/colors';
import type { ReportStatus } from '../types/api';
import { STATUS_INFO } from '../utils/labels';
import { FONT } from '../theme/typography';

export default function StatusBadge({ status }: { status: ReportStatus }) {
  const info = STATUS_INFO[status];
  return (
    <View
      style={[styles.badge, { backgroundColor: info.background }]}
      accessibilityLabel={`Status: ${info.label}`}
    >
      <Ionicons name={info.icon} size={14} color={COLORS.ink} />
      <Text style={styles.text}>{info.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  text: { color: COLORS.ink, fontSize: 12, fontFamily: FONT.bold },
});
