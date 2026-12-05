import { StyleSheet, Text, View } from 'react-native';
import { RADIUS_OPTIONS } from '../config/env';
import { COLORS } from '../theme/colors';
import { formatRadius } from '../utils/format';
import ChoiceChips from './ChoiceChips';
import { FONT } from '../theme/typography';

interface RadiusSelectorProps {
  value: number;
  onChange: (radius: number) => void;
}

export default function RadiusSelector({ value, onChange }: RadiusSelectorProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Radius area</Text>
      <ChoiceChips
        accessibilityLabel="Pilih radius area"
        options={RADIUS_OPTIONS.map((radius) => ({ value: radius, label: formatRadius(radius) }))}
        selected={value}
        onSelect={onChange}
        testIDPrefix="radius"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  label: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text, marginBottom: 6 },
});
