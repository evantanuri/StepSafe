import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, SPACING } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import type { Destination } from '../../types/integration';
import { facilityLabel } from '../../utils/destinations';
import { formatDistance } from '../../utils/format';
import FacilityTag from './FacilityTag';

const MAX_TAGS = 3;

export function placeMeta(destination: Destination): string {
  return [destination.category, destination.openHours ? `Buka ${destination.openHours}` : null]
    .filter(Boolean)
    .join(' · ');
}

interface PlaceRowProps {
  destination: Destination;
  distanceM: number;
  onPress: () => void;
}

export default function PlaceRow({ destination, distanceM, onPress }: PlaceRowProps) {
  const facilities = destination.accessibilityFacilities;
  const shown = facilities.slice(0, MAX_TAGS);
  const hidden = facilities.length - shown.length;
  const meta = placeMeta(destination);

  return (
    <Pressable
      testID={`place-${destination.id}`}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${destination.name}, ${formatDistance(distanceM)}`}
      accessibilityHint="Buka detail, jam berangkat, dan kondisi trotoar di sekitar tempat"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Ionicons name="restaurant-outline" size={20} color={COLORS.ink} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{destination.name}</Text>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {shown.length > 0 ? (
          <View style={styles.tags}>
            {shown.map((code) => (
              <FacilityTag key={code} label={facilityLabel(code)} />
            ))}
            {hidden > 0 ? <FacilityTag label={`+${hidden}`} accessibility={false} /> : null}
          </View>
        ) : null}
      </View>
      <Text style={styles.distance}>{formatDistance(distanceM)}</Text>
      <Ionicons name="chevron-forward" size={20} color={COLORS.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.ink,
  },
  pressed: { opacity: 0.6 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 16, lineHeight: 22, fontFamily: FONT.semibold, color: COLORS.text },
  meta: { fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.muted },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  distance: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
});
