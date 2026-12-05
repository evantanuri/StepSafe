import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G, Polygon } from 'react-native-svg';
import {
  HOP_TIMING,
  LOGO_CELLS,
  LOGO_COLORS,
  LOGO_SIZE,
  PAINT_ORDER,
  blockShape,
  toPoints,
} from './logoGeometry';

interface AnimatedLogoProps {
  /** Lebar logo dalam dp; tinggi mengikuti rasio logo. */
  width?: number;
  /** false untuk logo diam (misalnya di header). */
  animated?: boolean;
  testID?: string;
}

/**
 * Logo StepSafe 9 balok. Saat animated, tiap balok melompat bergantian
 * mengikuti jalur huruf S, sama dengan animasi Splash di Figma.
 * Animasi dimatikan jika pengguna mengaktifkan "Kurangi gerakan".
 */
export default function AnimatedLogo({ width = 220, animated = true, testID }: AnimatedLogoProps) {
  const scale = width / LOGO_SIZE.width;
  const height = LOGO_SIZE.height * scale;
  const lift = width * HOP_TIMING.liftRatio;
  // Garis sambungan tipis seperti logo asli; balok tetap menyatu karena semua lapisan
  // berbagi grid piksel yang sama (lihat komentar di bawah).
  const seamWidth = 0.008 * scale;
  const [offsets] = useState(() => LOGO_CELLS.map(() => new Animated.Value(0)));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => active && setReduceMotion(enabled))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const shouldAnimate = animated && !reduceMotion;

  useEffect(() => {
    if (!shouldAnimate) {
      offsets.forEach((value) => value.setValue(0));
      return undefined;
    }
    const hops = offsets.map((value) =>
      Animated.sequence([
        Animated.timing(value, {
          toValue: -lift,
          duration: HOP_TIMING.upMs,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: HOP_TIMING.downMs,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    const loop = Animated.loop(
      Animated.sequence([Animated.stagger(HOP_TIMING.staggerMs, hops), Animated.delay(HOP_TIMING.restMs)]),
    );
    loop.start();
    return () => loop.stop();
  }, [shouldAnimate, lift, offsets]);

  const blocks = useMemo(() => PAINT_ORDER.map((index) => ({ index, shape: blockShape(index) })), []);

  return (
    <View
      style={{ width, height }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Logo StepSafe"
      testID={testID}
    >
      {blocks.map(({ index, shape }) => (
        // Setiap lapisan seukuran logo penuh dan digeser hanya lewat transform, sehingga
        // semua balok berbagi grid piksel yang sama dan sambungannya rapat di ukuran kecil.
        <Animated.View
          key={index}
          testID={`logo-block-${index + 1}`}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { transform: [{ translateY: offsets[index] }] }]}
        >
          <Svg width={width} height={height}>
            <G transform={`translate(${shape.x * scale} ${shape.y * scale})`}>
              <Polygon points={toPoints(shape.left, scale)} fill={LOGO_COLORS.left} stroke={LOGO_COLORS.seamLight} strokeWidth={seamWidth} strokeLinejoin="round" />
              <Polygon points={toPoints(shape.right, scale)} fill={LOGO_COLORS.right} stroke={LOGO_COLORS.seamDark} strokeWidth={seamWidth} strokeLinejoin="round" />
              <Polygon points={toPoints(shape.top, scale)} fill={LOGO_COLORS.top} stroke={LOGO_COLORS.seamLight} strokeWidth={seamWidth} strokeLinejoin="round" />
              {shape.studs.map(([cx, cy], k) => (
                <Ellipse
                  key={`s${k}`}
                  cx={cx * scale}
                  cy={(cy + shape.studDrop) * scale}
                  rx={shape.studRx * scale}
                  ry={shape.studRy * scale}
                  fill={LOGO_COLORS.studSide}
                />
              ))}
              {shape.studs.map(([cx, cy], k) => (
                <Ellipse
                  key={`t${k}`}
                  cx={cx * scale}
                  cy={cy * scale}
                  rx={shape.studRx * scale}
                  ry={shape.studRy * scale}
                  fill={LOGO_COLORS.studTop}
                />
              ))}
            </G>
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

