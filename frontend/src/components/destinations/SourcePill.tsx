import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import type { SourceView } from '../../types/integration';

/**
 * Penanda status sumber mitra. Saat data segar tidak ada penanda sama sekali;
 * pill hanya muncul ketika ada yang perlu diketahui pengguna.
 */
export default function SourcePill({ view, testID }: { view: SourceView; testID?: string }) {
  if (view === 'live') return null;
  const stale = view === 'stale';
  return (
    <View
      testID={testID}
      style={[styles.pill, { backgroundColor: stale ? COLORS.warningSoft : COLORS.dangerSoft }]}
      accessibilityLabel={stale ? 'Status sumber: data tersimpan' : 'Status sumber: tidak tersedia'}
    >
      <Ionicons name={stale ? 'time-outline' : 'close-circle-outline'} size={14} color={COLORS.ink} />
      <Text style={styles.text}>{stale ? 'Tersimpan' : 'Tidak tersedia'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  text: { fontSize: 12, fontFamily: FONT.bold, color: COLORS.ink },
});
