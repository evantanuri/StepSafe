import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, hardShadow } from '../theme/colors';
import { PIN_STYLES, type PinKind } from '../utils/labels';
import { FONT } from '../theme/typography';

/** Legenda warna pin. Hanya menampilkan jenis pin yang sedang terlihat di peta. */
export default function MapLegend({ kinds }: { kinds: PinKind[] }) {
  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`Legenda peta: ${kinds.map((kind) => PIN_STYLES[kind].label).join(', ')}`}
      testID="map-legend"
    >
      {kinds.map((kind) => (
        <View key={kind} style={styles.row}>
          <Ionicons name="location" size={16} color={PIN_STYLES[kind].color} />
          <Text style={styles.text}>{PIN_STYLES[kind].label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 2,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontSize: 12, color: COLORS.text, fontFamily: FONT.semibold },
});
