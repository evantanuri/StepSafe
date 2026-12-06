import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, SPACING } from '../theme/colors';
import type { EnvironmentalConditions } from '../types/api';
import { formatRadius } from '../utils/format';
import { summarizeScore } from '../utils/walkability';
import Card from './Card';
import EnvironmentInfo from './EnvironmentInfo';
import { FONT } from '../theme/typography';

interface ScoreCardProps {
  title?: string;
  score: number;
  verifiedReportCount: number;
  radius: number;
  label?: string;
  disabilityBarrierCount?: number;
  environment?: EnvironmentalConditions;
}

function scoreColor(score: number): string {
  if (score >= 60) return COLORS.success;
  if (score >= 40) return COLORS.warning;
  return COLORS.danger;
}

export default function ScoreCard({
  title = 'Walkability Index',
  score,
  verifiedReportCount,
  radius,
  label,
  disabilityBarrierCount,
  environment,
}: ScoreCardProps) {
  const summary = summarizeScore(score, verifiedReportCount, label);
  const color = summary.hasEnoughData ? scoreColor(score) : COLORS.muted;
  // Di samping skor hanya label (misalnya "Cukup"); penjelasan dibuka lewat tombol panah.
  const [detailOpen, setDetailOpen] = useState(false);

  return (
    <Card title={title} subtitle={`Radius ${formatRadius(radius)} dari titik area`}>
      <View
        style={styles.row}
        accessible
        accessibilityLabel={
          summary.hasEnoughData
            ? `Skor ${summary.scoreText} dari 100, ${summary.headline}`
            : 'Skor belum tersedia, data belum cukup'
        }
        testID="score-summary"
      >
        <View style={[styles.scoreCircle, { borderColor: color }]}>
          <Text style={[styles.score, { color }]}>{summary.scoreText}</Text>
          {summary.hasEnoughData ? <Text style={styles.scoreMax}>/100</Text> : null}
        </View>
        <Text style={[styles.headline, { color }]}>{summary.headline}</Text>
        <Pressable
          onPress={() => setDetailOpen((prev) => !prev)}
          accessibilityRole="button"
          accessibilityState={{ expanded: detailOpen }}
          accessibilityLabel={detailOpen ? 'Sembunyikan penjelasan skor' : 'Tampilkan penjelasan skor'}
          hitSlop={8}
          style={[styles.toggle, detailOpen && styles.toggleOpen]}
          testID="score-detail-toggle"
        >
          <Ionicons name={detailOpen ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.ink} />
        </Pressable>
      </View>
      {detailOpen ? (
        <View style={styles.detailBox} testID="score-detail">
          <Text style={styles.detail}>{summary.detail}</Text>
          {summary.hasEnoughData && disabilityBarrierCount !== undefined ? (
            <Text style={styles.detail}>
              {disabilityBarrierCount} hambatan disabilitas (penalti 1,5 kali).
            </Text>
          ) : null}
        </View>
      ) : null}
      {environment ? <EnvironmentInfo environment={environment} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  scoreCircle: {
    width: 76,
    height: 76,
    borderRadius: RADIUS.pill,
    borderWidth: 6,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  score: { fontSize: 26, fontFamily: FONT.extrabold },
  scoreMax: { fontSize: 11, fontFamily: FONT.regular, color: COLORS.muted, marginTop: -2 },
  headline: { flex: 1, fontSize: 20, lineHeight: 26, fontFamily: FONT.extrabold },
  toggle: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.card,
  },
  toggleOpen: { backgroundColor: COLORS.primary },
  detailBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    gap: 4,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surfaceMuted,
  },
  detail: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.text, lineHeight: 20 },
});
