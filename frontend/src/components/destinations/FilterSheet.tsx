import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { BORDER, COLORS, SPACING } from '../../theme/colors';
import { FONT } from '../../theme/typography';
import {
  EMPTY_FILTER,
  FILTER_DISTANCES_M,
  FILTER_FACILITIES,
  facilityLabel,
  type DestinationFilter,
} from '../../utils/destinations';
import { formatRadius } from '../../utils/format';
import AppButton from '../AppButton';
import ChoiceChips, { MultiChoiceChips } from '../ChoiceChips';

const OPEN_MS = 260;
const CLOSE_MS = 200;
const SHEET_OFFSET = 640;

interface FilterSheetProps {
  visible: boolean;
  /** Filter yang sedang berlaku; draf dimulai dari sini setiap sheet dibuka. */
  initial: DestinationFilter;
  onApply: (filter: DestinationFilter) => void;
  /** Dipanggil setelah animasi tutup selesai. */
  onClose: () => void;
}

/**
 * Overlay filter dari bawah. Perubahan baru berlaku setelah "Terapkan";
 * menutup lewat X, area gelap, atau tombol kembali Android membuang draf.
 * Pasang ulang (key baru) setiap kali dibuka agar draf mulai dari filter aktif.
 */
export default function FilterSheet({ visible, initial, onApply, onClose }: FilterSheetProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [draft, setDraft] = useState<DestinationFilter>(initial);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    Animated.timing(progress, {
      toValue: 1,
      duration: reduceMotion ? 0 : OPEN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, progress, reduceMotion]);

  const close = useCallback(
    (afterClose?: () => void) => {
      Animated.timing(progress, {
        toValue: 0,
        duration: reduceMotion ? 0 : CLOSE_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        afterClose?.();
        onClose();
      });
    },
    [progress, reduceMotion, onClose],
  );

  const toggleFacility = (code: string) =>
    setDraft((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(code)
        ? prev.facilities.filter((item) => item !== code)
        : [...prev.facilities, code],
    }));

  // Menekan jarak yang sudah aktif menghapus batas jarak.
  const selectDistance = (meters: number) =>
    setDraft((prev) => ({ ...prev, maxDistanceM: prev.maxDistanceM === meters ? null : meters }));

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: progress }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => close()}
          accessibilityRole="button"
          accessibilityLabel="Tutup filter"
          testID="filter-scrim"
        />
      </Animated.View>
      <Animated.View
        testID="filter-sheet"
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + SPACING.xl },
          {
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [SHEET_OFFSET, 0] }) },
            ],
          },
        ]}
        accessibilityViewIsModal
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Filter tujuan
          </Text>
          <Pressable
            onPress={() => close()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Tutup filter"
            testID="filter-close"
          >
            <Ionicons name="close" size={26} color={COLORS.ink} />
          </Pressable>
        </View>

        <Text style={styles.label}>Fasilitas aksesibilitas</Text>
        <Text style={styles.hint}>Hanya tampilkan tempat yang punya fasilitas ini.</Text>
        <MultiChoiceChips
          options={FILTER_FACILITIES.map((code) => ({ value: code as string, label: facilityLabel(code) }))}
          selected={draft.facilities}
          onToggle={toggleFacility}
          accessibilityLabel="Fasilitas aksesibilitas"
          testIDPrefix="filter-facility"
        />

        <Text style={[styles.label, styles.spaced]}>Jarak maksimal</Text>
        <ChoiceChips
          options={FILTER_DISTANCES_M.map((meters) => ({ value: meters as number, label: formatRadius(meters) }))}
          selected={draft.maxDistanceM}
          onSelect={selectDistance}
          accessibilityLabel="Jarak maksimal"
          testIDPrefix="filter-distance"
        />

        <View style={styles.actions}>
          <View style={styles.action}>
            <AppButton
              title="Atur ulang"
              variant="outline"
              onPress={() => setDraft(EMPTY_FILTER)}
              testID="filter-reset"
            />
          </View>
          <View style={styles.action}>
            <AppButton
              title="Terapkan"
              icon="checkmark"
              onPress={() => {
                const applied = draft;
                close(() => onApply(applied));
              }}
              testID="filter-apply"
            />
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(17, 17, 17, 0.5)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: SPACING.md,
    paddingHorizontal: 20,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: BORDER,
    borderBottomWidth: 0,
    borderColor: COLORS.ink,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.ink,
    marginBottom: SPACING.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg },
  title: { flex: 1, fontSize: 18, lineHeight: 24, fontFamily: FONT.bold, color: COLORS.text },
  label: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text, marginBottom: SPACING.xs },
  spaced: { marginTop: SPACING.lg },
  hint: { fontSize: 12, fontFamily: FONT.medium, color: COLORS.muted, marginBottom: SPACING.sm },
  actions: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.xl },
  action: { flex: 1 },
});
