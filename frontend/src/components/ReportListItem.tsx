import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, hardShadow } from '../theme/colors';
import type { SidewalkReport } from '../types/api';
import { formatDistance, formatTimeAgo } from '../utils/format';
import { CATEGORY_INFO, SEVERITY_LABELS, STATUS_INFO } from '../utils/labels';
import StatusBadge from './StatusBadge';
import { FONT } from '../theme/typography';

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
        <Ionicons name={category.icon} size={22} color={COLORS.ink} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{category.label}</Text>
        <StatusBadge status={report.status} />
        <Text style={styles.meta}>{meta}</Text>
        {report.is_disability_barrier ? (
          <Text style={styles.barrier}>Hambatan disabilitas</Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={COLORS.ink} />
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
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    marginBottom: 12,
    ...hardShadow(4),
    minHeight: 64,
  },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }], ...hardShadow(2) },
  icon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGood: { backgroundColor: COLORS.successSoft },
  body: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontFamily: FONT.bold, color: COLORS.text },
  meta: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted },
  barrier: { fontSize: 12, color: COLORS.accent, fontFamily: FONT.bold },
});
