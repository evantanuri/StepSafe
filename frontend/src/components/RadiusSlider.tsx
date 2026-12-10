import { useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, SPACING, hardShadow } from '../theme/colors';
import { FONT } from '../theme/typography';
import { formatRadius } from '../utils/format';

/** Jarak antar titik henti pada trek, dalam dp. Cukup lebar untuk disentuh jari. */
export const RADIUS_STEP_DP = 44;
const THUMB = 28;

/**
 * Titik henti terdekat dari posisi sentuh (0 = paling atas). Nilai terbesar ada di atas,
 * mengikuti arah "lebih jauh" pada slider vertikal.
 */
export function stopIndexFromOffset(offsetY: number, stopCount: number, step = RADIUS_STEP_DP): number {
  return Math.min(stopCount - 1, Math.max(0, Math.round(offsetY / step)));
}

interface RadiusSliderProps {
  value: number;
  /** Urut naik, misalnya [250, 500, 1000, 2000]. */
  options: readonly number[];
  onChange: (radius: number) => void;
}

/**
 * Slider radius vertikal dengan titik henti. Saat digeser hanya pratinjau yang berubah;
 * radius baru dikirim ketika jari dilepas, jadi geseran tidak memanggil API berulang.
 * Pembaca layar memakai aksi naik/turun (role adjustable).
 */
export default function RadiusSlider({ value, options, onChange }: RadiusSliderProps) {
  const stops = [...options].reverse();
  const currentIndex = Math.max(0, stops.indexOf(value));
  const [preview, setPreview] = useState<number | null>(null);
  const shownIndex = preview ?? currentIndex;

  const latest = useRef({ stops, onChange, value });
  useEffect(() => {
    latest.current = { stops, onChange, value };
  });

  const [responder] = useState(() => {
    const indexAt = (y: number) => stopIndexFromOffset(y - THUMB / 2, latest.current.stops.length);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Jangan lepaskan sentuhan ke peta di bawahnya selama slider digeser.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event) => setPreview(indexAt(event.nativeEvent.locationY)),
      onPanResponderMove: (event) => setPreview(indexAt(event.nativeEvent.locationY)),
      onPanResponderRelease: (event) => {
        const next = latest.current.stops[indexAt(event.nativeEvent.locationY)];
        setPreview(null);
        if (next !== undefined && next !== latest.current.value) latest.current.onChange(next);
      },
      onPanResponderTerminate: () => setPreview(null),
    });
  });

  const step = (direction: 1 | -1) => {
    // Naik berarti radius lebih besar, yaitu indeks lebih kecil karena nilai terbesar di atas.
    const nextIndex = Math.min(stops.length - 1, Math.max(0, currentIndex - direction));
    if (nextIndex !== currentIndex) onChange(stops[nextIndex]);
  };

  const trackHeight = (stops.length - 1) * RADIUS_STEP_DP;

  return (
    <View style={styles.card} testID="radius-slider">
      <Text style={styles.value}>{formatRadius(stops[shownIndex])}</Text>
      <View
        {...responder.panHandlers}
        style={[styles.body, { height: trackHeight + THUMB }]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Radius area"
        accessibilityValue={{ text: formatRadius(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
        testID="radius-slider-track"
      >
        {/* Anak elemen tidak menangkap sentuhan agar locationY selalu relatif ke trek. */}
        <View style={styles.labels}>
          {stops.map((stop, index) => (
            <Text
              key={stop}
              style={[styles.label, { top: index * RADIUS_STEP_DP + THUMB / 2 - 9 }, index === shownIndex && styles.labelActive]}
            >
              {formatRadius(stop)}
            </Text>
          ))}
        </View>
        <View style={styles.trackColumn}>
          <View style={[styles.track, { height: trackHeight, top: THUMB / 2 }]} />
          <View
            style={[styles.fill, { top: THUMB / 2 + shownIndex * RADIUS_STEP_DP, height: trackHeight - shownIndex * RADIUS_STEP_DP }]}
          />
          {stops.map((stop, index) => (
            <View key={stop} style={[styles.tick, { top: index * RADIUS_STEP_DP + THUMB / 2 - 3 }]} />
          ))}
          <View style={[styles.thumb, { top: shownIndex * RADIUS_STEP_DP }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 104,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
  value: { fontSize: 15, fontFamily: FONT.extrabold, color: COLORS.ink, textAlign: 'center', marginBottom: SPACING.xs },
  body: { flexDirection: 'row' },
  labels: { flex: 1, pointerEvents: 'none' },
  label: { position: 'absolute', right: 6, fontSize: 12, lineHeight: 18, fontFamily: FONT.medium, color: COLORS.muted },
  labelActive: { fontFamily: FONT.bold, color: COLORS.ink },
  trackColumn: { width: THUMB, pointerEvents: 'none' },
  track: {
    position: 'absolute',
    left: THUMB / 2 - 4,
    width: 8,
    borderRadius: 4,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  fill: { position: 'absolute', left: THUMB / 2 - 4, width: 8, borderRadius: 4, backgroundColor: COLORS.primary, borderWidth: 1.5, borderColor: COLORS.ink },
  tick: { position: 'absolute', left: THUMB / 2 - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.ink },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: COLORS.primary,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
});
