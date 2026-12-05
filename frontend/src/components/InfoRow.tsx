import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { FONT } from '../theme/typography';

export default function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  label: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted, flexShrink: 0 },
  value: { fontSize: 14, color: COLORS.text, fontFamily: FONT.semibold, flex: 1, textAlign: 'right' },
});
