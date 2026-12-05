import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, COLORS, RADIUS, SPACING, hardShadow } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import AnimatedLogo from '../brand/AnimatedLogo';
import SplashReplay from '../brand/SplashReplay';

// Kerangka Masuk dan Daftar sesuai frame "02 Login" dan "03 Register" di Figma:
// latar navy, foto trotoar yang memudar ke navy, chip merek di kiri atas,
// lalu kartu form krem dengan bayangan amber.
// Perpindahan Masuk/Daftar meniru Smart Animate Figma dalam satu layar: banner memanjang
// atau menyusut, penanda tab meluncur, judul dan form bertukar dengan crossfade, dan tinggi
// kartu ikut beranimasi. Semua digerakkan Animated (tidak memakai LayoutAnimation, yang
// tidak andal di arsitektur baru Android).
// Foto: Luis Gonzalez (Pexels), lisensi Pexels.

export type AuthTab = 'Masuk' | 'Daftar';

const TABS: AuthTab[] = ['Masuk', 'Daftar'];

/** Tinggi banner per tab, sama dengan frame Figma. */
export const BANNER_HEIGHT: Record<AuthTab, number> = { Masuk: 400, Daftar: 240 };
export const AUTH_TRANSITION_MS = 350;

const COPY: Record<AuthTab, { headline: string; subtitle: string }> = {
  Masuk: {
    headline: 'Jalan kaki lebih aman, mulai dari trotoar.',
    subtitle: 'Cek kondisi trotoar dan laporkan hambatan di sekitarmu.',
  },
  Daftar: {
    headline: 'Buat akun StepSafe',
    subtitle: 'Akun dipakai untuk mengirim laporan dan memvalidasi laporan pengguna lain.',
  },
};

interface AuthLayoutProps {
  initialTab?: AuthTab;
  /** Isi kartu untuk tiap tab. */
  renderForm: (tab: AuthTab) => ReactNode;
}

const CARD_OVERLAP = 44;
const SEGMENT_PAD = 4;
const SEGMENT_GAP = 4;
const EASING = Easing.inOut(Easing.cubic);

/** 0 = Masuk, 1 = Daftar. */
const position = (tab: AuthTab) => (tab === 'Masuk' ? 0 : 1);

export default function AuthLayout({ initialTab = 'Masuk', renderForm }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState<AuthTab>(initialTab);
  // Selama transisi kedua form dipasang agar bisa crossfade; setelahnya hanya form aktif.
  const [mounted, setMounted] = useState<AuthTab[]>([initialTab]);
  const [animating, setAnimating] = useState(false);
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [splashVisible, setSplashVisible] = useState(false);
  const hideSplash = useCallback(() => setSplashVisible(false), []);
  const [progress] = useState(() => new Animated.Value(position(initialTab)));
  const [formHeight] = useState(() => new Animated.Value(0));
  const heights = useRef<Partial<Record<AuthTab, number>>>({});

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => alive && setReduceMotion(enabled))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const duration = reduceMotion ? 0 : AUTH_TRANSITION_MS;

  const switchTo = (next: AuthTab) => {
    if (next === active || animating) return;
    formHeight.setValue(heights.current[active] ?? 0);
    setAnimating(true);
    setMounted([active, next]);
    setActive(next);
    Animated.timing(progress, {
      toValue: position(next),
      duration,
      easing: EASING,
      useNativeDriver: false,
    }).start(() => {
      setMounted([next]);
      setAnimating(false);
    });
  };

  const onFormLayout = (tab: AuthTab) => (event: LayoutChangeEvent) => {
    const height = event.nativeEvent.layout.height;
    heights.current[tab] = height;
    // Tinggi form tujuan baru diketahui setelah dipasang, lalu kartu dianimasikan ke tinggi itu.
    if (animating && tab === active) {
      Animated.timing(formHeight, { toValue: height, duration, easing: EASING, useNativeDriver: false }).start();
    }
  };

  const bannerHeight = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [BANNER_HEIGHT.Masuk + insets.top, BANNER_HEIGHT.Daftar + insets.top],
  });
  const fadeFor = (tab: AuthTab) =>
    progress.interpolate(
      tab === 'Masuk'
        ? { inputRange: [0, 0.6, 1], outputRange: [1, 0, 0] }
        : { inputRange: [0, 0.4, 1], outputRange: [0, 0, 1] },
    );
  const slideFor = (tab: AuthTab) =>
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: tab === 'Masuk' ? [0, -12] : [12, 0],
    });
  const segmentInner = segmentWidth - BORDER * 2;
  const indicatorWidth = (segmentInner - SEGMENT_PAD * 2 - SEGMENT_GAP) / 2;
  const indicatorShift = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, indicatorWidth + SEGMENT_GAP],
  });

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.xl }]}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={[styles.banner, { height: bannerHeight }]} testID="auth-banner">
            <Image
              source={require('../../../assets/login-banner.jpg')}
              style={styles.photo}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <LinearGradient
              style={StyleSheet.absoluteFill}
              colors={['rgba(19, 35, 58, 0.15)', 'rgba(19, 35, 58, 0.25)', COLORS.navy]}
              locations={[0, 0.45, 1]}
              pointerEvents="none"
            />
            <Pressable
              onPress={() => setSplashVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="StepSafe"
              accessibilityHint="Memutar ulang animasi logo"
              hitSlop={8}
              style={({ pressed }) => [
                styles.chip,
                { marginTop: insets.top + SPACING.lg },
                pressed && styles.chipPressed,
              ]}
              testID="auth-brand-chip"
            >
              <AnimatedLogo width={35} animated={false} />
              <Text style={styles.chipText}>StepSafe</Text>
            </Pressable>
            {TABS.map((tab) => {
              const on = tab === active;
              return (
                <Animated.View
                  key={tab}
                  pointerEvents="none"
                  accessibilityElementsHidden={!on}
                  importantForAccessibility={on ? 'auto' : 'no-hide-descendants'}
                  style={[
                    styles.headline,
                    { bottom: CARD_OVERLAP + SPACING.lg, opacity: fadeFor(tab), transform: [{ translateY: slideFor(tab) }] },
                  ]}
                >
                  <Text style={styles.title} accessibilityRole={on ? 'header' : undefined}>
                    {COPY[tab].headline}
                  </Text>
                  <Text style={styles.subtitle}>{COPY[tab].subtitle}</Text>
                </Animated.View>
              );
            })}
          </Animated.View>

          <View style={styles.card}>
            <View
              style={styles.segmented}
              accessibilityRole="tablist"
              onLayout={(event) => setSegmentWidth(event.nativeEvent.layout.width)}
            >
              {segmentWidth > 0 ? (
                <Animated.View
                  pointerEvents="none"
                  style={[styles.indicator, { width: indicatorWidth, transform: [{ translateX: indicatorShift }] }]}
                />
              ) : null}
              {TABS.map((tab) => {
                const on = tab === active;
                return (
                  <Pressable
                    key={tab}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={tab}
                    onPress={() => switchTo(tab)}
                    style={[styles.segment, on && segmentWidth === 0 && styles.segmentActive]}
                    testID={`auth-tab-${tab}`}
                  >
                    <Text style={[styles.segmentText, on && styles.segmentTextActive]}>{tab}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Animated.View style={animating ? { height: formHeight, overflow: 'hidden' } : undefined}>
              {mounted.map((tab) => (
                <Animated.View
                  key={tab}
                  onLayout={onFormLayout(tab)}
                  pointerEvents={tab === active ? 'auto' : 'none'}
                  accessibilityElementsHidden={tab !== active}
                  importantForAccessibility={tab === active ? 'auto' : 'no-hide-descendants'}
                  style={[
                    styles.form,
                    animating && styles.formOverlay,
                    { opacity: fadeFor(tab), transform: [{ translateY: slideFor(tab) }] },
                  ]}
                >
                  {renderForm(tab)}
                </Animated.View>
              ))}
            </Animated.View>
          </View>

          <Text style={styles.note}>Gunakan data uji, bukan data pribadi.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <SplashReplay visible={splashVisible} onDone={hideSplash} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.navy },
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  banner: { overflow: 'hidden', backgroundColor: COLORS.navy },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  form: { gap: 6 },
  formOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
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
  chipPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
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
    gap: SEGMENT_GAP,
    padding: SEGMENT_PAD,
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
  indicator: {
    position: 'absolute',
    left: SEGMENT_PAD,
    top: SEGMENT_PAD,
    bottom: SEGMENT_PAD,
    borderRadius: RADIUS.pill,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.primary,
    ...hardShadow(2),
  },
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
