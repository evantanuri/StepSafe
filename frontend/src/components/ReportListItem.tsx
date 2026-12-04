import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/colors';
import type { SidewalkReport } from '../types/api';
import { formatDistance, formatTimeAgo } from '../utils/format';
import { CATEGORY_INFO, SEVERITY_LABELS, STATUS_INFO } from '../utils/labels';
import StatusBadge from './StatusBadge';

interface ReportListItemProps {
  report: SidewalkReport;
  distance?: number;
  onPress: () => void;
}

export default function ReportListItem({ report, distance, onPress }: ReportListItemProps) {
  const category = CATEGORY_INFO[report.category];
  const isGood = report.category === 'good_condition';
  const meta = [
    isGood ? null : `Keparahan ${report.severity} (${SEVERITY_LABELS[report.severity] ?? '-'})`,
    distance !== undefined ? formatDistance(distance) : null,
    formatTimeAgo(report.created_at),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${category.label}, ${STATUS_INFO[report.status].label}. ${meta}${
        report.is_disability_barrier ? '. Hambatan disabilitas' : ''
      }`}
      accessibilityHint="Buka detail laporan"
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      testID={`report-item-${report.id}`}
    >
      <View style={[styles.icon, isGood && styles.iconGood]}>
        <Ionicons name={category.icon} size={22} color={isGood ? COLORS.success : COLORS.accent} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{category.label}</Text>
        <StatusBadge status={report.status} />
        <Text style={styles.meta}>{meta}</Text>
        {report.is_disability_barrier ? (
          <Text style={styles.barrier}>Hambatan disabilitas</Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
    minHeight: 64,
  },
  pressed: { opacity: 0.7 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FDEEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGood: { backgroundColor: COLORS.successSoft },
  body: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.muted },
  barrier: { fontSize: 12, color: COLORS.accent, fontWeight: '700' },
});
