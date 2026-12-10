import { StyleSheet, Text, View } from 'react-native';
import { COLORS, SPACING } from '../theme/colors';
import { FONT } from '../theme/typography';
import type { DominantIssue } from '../types/api';
import { CATEGORY_INFO } from '../utils/labels';
import Card from './Card';

/** Isu terverifikasi terbanyak di sekitar titik, dipakai di Ringkasan dan Detail Tujuan. */
export default function DominantIssues({ issues }: { issues: DominantIssue[] }) {
  const maxCount = Math.max(1, ...issues.map((issue) => issue.count));
  return (
    <Card title="Isu dominan">
      {issues.length === 0 ? (
        <Text style={styles.empty}>
          Belum ada isu terverifikasi di radius ini. Laporan yang masih menunggu verifikasi belum
          dihitung.
        </Text>
      ) : (
        issues.map((issue) => (
          <View
            key={issue.category}
            style={styles.row}
            accessible
            accessibilityLabel={`${CATEGORY_INFO[issue.category].label}: ${issue.count} laporan`}
          >
            <Text style={styles.label}>{CATEGORY_INFO[issue.category].label}</Text>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  issue.category === 'good_condition' && styles.fillGood,
                  { width: `${(issue.count / maxCount) * 100}%` },
                ]}
              />
            </View>
            <Text style={styles.count}>{issue.count}</Text>
          </View>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginVertical: 5 },
  label: { width: 130, fontSize: 14, fontFamily: FONT.regular, color: COLORS.text },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.mutedSoft,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: COLORS.accent },
  fillGood: { backgroundColor: COLORS.success },
  count: { width: 28, textAlign: 'right', fontFamily: FONT.bold, color: COLORS.text },
});
