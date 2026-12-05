import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BORDER, COLORS, RADIUS, SPACING, hardShadow } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import AnimatedLogo from '../brand/AnimatedLogo';

// Kerangka Login dan Register sesuai frame "02 Login" dan "03 Register" di Figma:
// latar navy, foto trotoar yang memudar ke navy, chip merek di kiri atas,
// lalu kartu form krem dengan bayangan amber.
// Foto: Luis Gonzalez (Pexels), lisensi Pexels.

type AuthTab = 'Masuk' | 'Daftar';

interface AuthLayoutProps {
  active: AuthTab;
  onSwitch: (tab: AuthTab) => void;
  bannerHeight: number;
  headline: string;
  subtitle?: string;
  children: ReactNode;
}

const CARD_OVERLAP = 44;

export default function AuthLayout({ active, onSwitch, bannerHeight, headline, subtitle, children }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.banner, { height: bannerHeight + insets.top }]}>
            <Image
              source={require('../../../assets/login-banner.jpg')}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={COLORS.navy} stopOpacity={0.15} />
                  <Stop offset="0.45" stopColor={COLORS.navy} stopOpacity={0.25} />
                  <Stop offset="1" stopColor={COLORS.navy} stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#fade)" />
            </Svg>
            <View style={[styles.chip, { marginTop: insets.top + SPACING.lg }]}>
              <AnimatedLogo width={35} animated={false} />
              <Text style={styles.chipText}>StepSafe</Text>
            </View>
            <View style={[styles.headline, { bottom: CARD_OVERLAP + SPACING.lg }]}>
              <Text style={styles.title} accessibilityRole="header">
                {headline}
              </Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.segmented} accessibilityRole="tablist">
              {(['Masuk', 'Daftar'] as const).map((tab) => {
                const on = tab === active;
                return (
                  <Pressable
                    key={tab}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={tab}
                    onPress={() => (on ? undefined : onSwitch(tab))}
                    style={[styles.segment, on && styles.segmentActive]}
                    testID={`auth-tab-${tab}`}
                  >
                    <Text style={[styles.segmentText, on && styles.segmentTextActive]}>{tab}</Text>
                  </Pressable>
                );
              })}
            </View>
            {children}
          </View>

          <Text style={styles.note}>Gunakan data uji, bukan data pribadi.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  banner: { overflow: 'hidden' },
  chip: {
    marginLeft: 20,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.background,
    ...hardShadow(2),
  },
  chipText: { fontSize: 16, lineHeight: 22, fontFamily: FONT.extrabold, color: COLORS.ink },
  headline: { position: 'absolute', left: 20, right: 20, gap: 6 },
  title: { fontSize: 22, lineHeight: 28, fontFamily: FONT.extrabold, color: COLORS.onDark },
  subtitle: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.onDark },
  card: {
    marginTop: -CARD_OVERLAP,
    marginHorizontal: 20,
    padding: 20,
    gap: 6,
    backgroundColor: COLORS.background,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    borderRadius: RADIUS.lg,
    ...hardShadow(6, COLORS.primary),
  },
  segmented: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.pill,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.surfaceMuted,
  },
  segment: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: BORDER,
    borderColor: 'transparent',
  },
  segmentActive: { backgroundColor: COLORS.primary, borderColor: COLORS.ink, ...hardShadow(2) },
  segmentText: { fontSize: 16, fontFamily: FONT.bold, color: COLORS.muted },
  segmentTextActive: { fontFamily: FONT.extrabold, color: COLORS.ink },
  note: {
    marginTop: SPACING.lg,
    marginHorizontal: 20,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FONT.medium,
    color: COLORS.onDark,
  },
});
