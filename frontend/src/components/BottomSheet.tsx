import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, PanResponder, StyleSheet, View } from 'react-native';
import { BORDER, COLORS, RADIUS } from '../theme/colors';

// Lembar bawah yang bisa ditarik lewat pegangan di bagian atasnya (komponen "Bottom sheet"
// dan "Handle" di frame Peta Figma). Hanya pegangan yang menangkap geseran, sehingga daftar
// di dalamnya tetap bisa di-scroll seperti biasa.

export const HANDLE_HEIGHT = 32;

interface BottomSheetProps {
  /** Posisi atas lembar (dp dari atas wadah) untuk tiap titik berhenti, urut dari paling atas. */
  snapPoints: number[];
  index: number;
  onIndexChange: (index: number) => void;
  /** Label aksesibilitas pegangan untuk titik berhenti yang sedang aktif. */
  handleLabel: string;
  children: ReactNode;
  testID?: string;
}

const SNAP_MS = 260;

function nearestIndex(points: number[], value: number): number {
  return points.reduce(
    (best, point, i) => (Math.abs(point - value) < Math.abs(points[best] - value) ? i : best),
    0,
  );
}

export default function BottomSheet({
  snapPoints,
  index,
  onIndexChange,
  handleLabel,
  children,
  testID,
}: BottomSheetProps) {
  const [top] = useState(() => new Animated.Value(snapPoints[index] ?? 0));
  const [dragging, setDragging] = useState(false);
  // Array titik berhenti baru dibuat tiap render induk; stabilkan berdasarkan nilainya agar
  // PanResponder tidak dibuat ulang di tengah geseran.
  const pointsKey = snapPoints.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const points = useMemo(() => snapPoints, [pointsKey]);

  // Pindah dengan animasi setiap titik berhenti atau ukuran wadah berubah.
  const target = points[index] ?? 0;
  useEffect(() => {
    if (dragging) return;
    Animated.timing(top, {
      toValue: target,
      duration: SNAP_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [target, dragging, top]);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
        onPanResponderGrant: () => {
          top.stopAnimation();
          setDragging(true);
        },
        onPanResponderMove: (_, g) => {
          const current = index;
          const min = points[0];
          const max = points[points.length - 1];
          top.setValue(Math.min(Math.max(points[current] + g.dy, min), max));
        },
        onPanResponderRelease: (_, g) => {
          const current = index;
          // Proyeksikan sedikit ke arah lemparan agar sentakan cepat berpindah titik.
          const projected = points[current] + g.dy + g.vy * 120;
          setDragging(false);
          // Sentuhan tanpa geseran dianggap ketukan: buka penuh, atau kembali jika sudah penuh.
          if (Math.abs(g.dy) < 4 && Math.abs(g.dx) < 4) {
            onIndexChange(current === 0 ? Math.min(1, points.length - 1) : 0);
            return;
          }
          const next = nearestIndex(points, projected);
          if (next === current) {
            Animated.timing(top, {
              toValue: points[current],
              duration: SNAP_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: false,
            }).start();
          } else {
            onIndexChange(next);
          }
        },
        onPanResponderTerminate: () => setDragging(false),
      }),
    [top, points, index, onIndexChange],
  );

  // Untuk pembaca layar: ketuk dua kali pada pegangan mengganti ukuran lembar.
  const toggle = () => onIndexChange(index === 0 ? Math.min(1, points.length - 1) : 0);

  return (
    <Animated.View style={[styles.sheet, { top }]} testID={testID}>
      <View
        {...responder.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={handleLabel}
        accessibilityHint="Ketuk untuk mengganti ukuran, atau geser ke atas dan ke bawah"
        onAccessibilityTap={toggle}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'activate') toggle();
        }}
        style={styles.handleArea}
        testID={testID ? `${testID}-handle` : undefined}
      >
        <View style={styles.handle} />
      </View>
      <View style={styles.body}>{children}</View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    borderTopWidth: BORDER,
    borderTopColor: COLORS.ink,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  handleArea: { height: HANDLE_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 48, height: 6, borderRadius: 3, backgroundColor: COLORS.ink },
  body: { flex: 1 },
});
