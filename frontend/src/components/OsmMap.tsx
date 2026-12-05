import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { MAP_PAGE_ORIGIN } from '../config/env';
import { COLORS, RADIUS } from '../theme/colors';
import type { Coordinates } from '../utils/geo';
import {
  buildMapHtml,
  parseMapEvent,
  updateScript,
  viewKeyFor,
  type MapCircleSpec,
  type MapInteraction,
  type MapMarkerSpec,
  type MapViewSpec,
} from './osm/mapHtml';
import { FONT } from '../theme/typography';

interface OsmMapProps {
  view: MapViewSpec;
  circle?: MapCircleSpec | null;
  markers?: MapMarkerSpec[];
  userLocation?: Coordinates | null;
  interaction?: MapInteraction;
  onPress?: (coords: Coordinates) => void;
  onLongPress?: (coords: Coordinates) => void;
  onMarkerPress?: (id: string) => void;
  /**
   * Dipanggil true saat jari menyentuh peta dan false saat dilepas. Dipakai layar yang
   * menaruh peta di dalam ScrollView agar scroll halaman berhenti selama peta digeser.
   */
  onTouchActiveChange?: (active: boolean) => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Peta OpenStreetMap (Leaflet di WebView). Tidak memerlukan API key, sehingga
 * tampil sama di Expo Go maupun APK. Informasi pada peta juga tersedia sebagai
 * daftar di layar pemanggil agar tetap dapat diakses pembaca layar.
 */
export default function OsmMap({
  view,
  circle = null,
  markers = [],
  userLocation = null,
  interaction = 'full',
  onPress,
  onLongPress,
  onMarkerPress,
  onTouchActiveChange,
  style,
  accessibilityLabel,
  testID,
}: OsmMapProps) {
  // react-native-webview 14 mendeklarasikan WebView<P = undefined>, sehingga
  // WebViewProps & undefined menjadi never di TypeScript strict. P diisi object.
  const webRef = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);
  const [tileError, setTileError] = useState(false);
  const handlers = useRef({ onPress, onLongPress, onMarkerPress });

  useEffect(() => {
    handlers.current = { onPress, onLongPress, onMarkerPress };
  });

  const html = useMemo(() => buildMapHtml(interaction), [interaction]);

  // Dibandingkan sebagai string agar state hanya dikirim saat isinya berubah;
  // pengiriman ulang menutup popup yang sedang terbuka.
  const script = updateScript({
    view,
    viewKey: viewKeyFor(view),
    circle,
    markers,
    userLocation,
  });

  useEffect(() => {
    if (ready) webRef.current?.injectJavaScript(script);
  }, [ready, script]);

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMapEvent(event.nativeEvent.data);
    if (!message) return;
    switch (message.type) {
      case 'ready':
        setReady(true);
        break;
      case 'press':
        handlers.current.onPress?.({ latitude: message.latitude, longitude: message.longitude });
        break;
      case 'longpress':
        handlers.current.onLongPress?.({ latitude: message.latitude, longitude: message.longitude });
        break;
      case 'marker':
        handlers.current.onMarkerPress?.(message.id);
        break;
      case 'tileerror':
        setTileError(true);
        break;
      default:
        break;
    }
  };

  return (
    <View
      style={[styles.container, style]}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onTouchStart={() => onTouchActiveChange?.(true)}
      onTouchEnd={() => onTouchActiveChange?.(false)}
      onTouchCancel={() => onTouchActiveChange?.(false)}
    >
      <WebView<object>
        ref={webRef}
        style={styles.web}
        originWhitelist={['*']}
        source={{ html, baseUrl: MAP_PAGE_ORIGIN }}
        onMessage={onMessage}
        onLoadStart={() => setReady(false)}
        // Android dapat menghentikan proses WebView; muat ulang halaman peta.
        onRenderProcessGone={() => webRef.current?.reload()}
        onShouldStartLoadWithRequest={(request) => {
          const internal =
            request.url.startsWith(MAP_PAGE_ORIGIN) ||
            request.url.startsWith('about:') ||
            request.url.startsWith('data:');
          if (internal) return true;
          // Tautan atribusi OSM dibuka di peramban, bukan di dalam peta.
          void Linking.openURL(request.url);
          return false;
        }}
        javaScriptEnabled
        scrollEnabled={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
      />
      {tileError ? (
        <View style={styles.tileError}>
          <Text style={styles.tileErrorText}>
            Gambar peta tidak dapat dimuat. Periksa internet; daftar tetap tersedia.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden', backgroundColor: '#E8EEF0' },
  web: { flex: 1, backgroundColor: 'transparent' },
  tileError: {
    pointerEvents: 'none',
    position: 'absolute',
    top: 8,
    left: 56,
    right: 64,
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.sm,
    padding: 6,
  },
  tileErrorText: { fontSize: 12, color: COLORS.warning, fontFamily: FONT.semibold },
});
