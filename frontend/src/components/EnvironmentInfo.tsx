import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import type { EnvironmentalConditions } from '../types/api';
import { summarizeEnvironment } from '../utils/walkability';
import { FONT } from '../theme/typography';

export default function EnvironmentInfo({ environment }: { environment: EnvironmentalConditions }) {
  const summary = summarizeEnvironment(environment);
  return (
    <View style={styles.wrapper}>
      <View style={styles.titleRow}>
        <Ionicons name="partly-sunny-outline" size={18} color={COLORS.ink} />
        <Text style={styles.title}>Cuaca dan udara (Open-Meteo)</Text>
      </View>
      {summary.items.map((item) => (
        <View key={item.label} style={styles.row}>
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.value}>{item.value}</Text>
        </View>
      ))}
      {summary.note ? <Text style={styles.note}>{summary.note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.divider },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  title: { fontSize: 14, fontFamily: FONT.bold, color: COLORS.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  label: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted },
  value: { fontSize: 14, color: COLORS.text, fontFamily: FONT.semibold },
  note: { marginTop: 4, fontSize: 13, fontFamily: FONT.regular, color: COLORS.warning },
});
