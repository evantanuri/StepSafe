import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { RADIUS } from '../theme/colors';
import type { ReportStatus } from '../types/api';
import { STATUS_INFO } from '../utils/labels';

export default function StatusBadge({ status }: { status: ReportStatus }) {
  const info = STATUS_INFO[status];
  return (
    <View
      style={[styles.badge, { backgroundColor: info.background }]}
      accessibilityLabel={`Status: ${info.label}`}
    >
      <Ionicons name={info.icon} size={14} color={info.color} />
      <Text style={[styles.text, { color: info.color }]}>{info.label}</Text>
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
  },
  text: { fontSize: 12, fontWeight: '700' },
});
