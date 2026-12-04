import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/colors';
import { PIN_STYLES, type PinKind } from '../utils/labels';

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
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: RADIUS.md,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
});
