import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import AnimatedLogo from './AnimatedLogo';

// Splash dalam aplikasi, sesuai frame "01 Splash" di Figma: latar navy,
// logo 9 balok yang melompat bergantian, tanpa progress bar.
const NAVY = COLORS.navy;
const ON_DARK = COLORS.onDark;

export default function BrandSplash({ message }: { message?: string }) {
  return (
    <View style={styles.container} accessibilityLiveRegion="polite" testID="brand-splash">
      <StatusBar style="light" />
      <AnimatedLogo width={220} />
      <Text style={styles.name}>StepSafe</Text>
      <Text style={styles.tagline}>{message ?? 'Step out · Stay safe'}</Text>
      <Text style={styles.footer}>Kelompok StepSafe · K01</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center', gap: 14 },
  name: { color: ON_DARK, fontSize: 30, fontFamily: FONT.extrabold, marginTop: 8 },
  tagline: { color: ON_DARK, fontSize: 16, fontFamily: FONT.regular },
  footer: { position: 'absolute', bottom: 48, color: ON_DARK, fontSize: 12, fontFamily: FONT.medium, opacity: 0.85 },
});
