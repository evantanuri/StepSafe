import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/colors';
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
        <View style={styles.text}>
          <Text style={[styles.headline, { color }]}>{summary.headline}</Text>
          <Text style={styles.detail}>{summary.detail}</Text>
          {summary.hasEnoughData && disabilityBarrierCount !== undefined ? (
            <Text style={styles.detail}>
              {disabilityBarrierCount} hambatan disabilitas (penalti 1,5 kali).
            </Text>
          ) : null}
        </View>
      </View>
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
  text: { flex: 1, gap: 2 },
  headline: { fontSize: 18, fontFamily: FONT.extrabold },
  detail: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, lineHeight: 18 },
});
