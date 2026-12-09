import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../../theme/colors';
import { FONT } from '../../theme/typography';

/** Fasilitas tempat: amber untuk fasilitas aksesibilitas, krem untuk fasilitas umum. */
export default function FacilityTag({ label, accessibility = true }: { label: string; accessibility?: boolean }) {
  return (
    <View style={[styles.tag, accessibility ? styles.accent : styles.general]}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  accent: { backgroundColor: COLORS.primarySoft },
  general: { backgroundColor: COLORS.surfaceMuted },
  text: { fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.ink },
});
