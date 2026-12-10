import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Banner from '../components/Banner';
import MapLegend from '../components/MapLegend';
import OsmMap from '../components/OsmMap';
import RadiusSlider from '../components/RadiusSlider';
import IconButton from '../components/IconButton';
import ScoreCard from '../components/ScoreCard';
import SearchField from '../components/SearchField';
import { ErrorView, LoadingView } from '../components/StateViews';
import { RADIUS_OPTIONS } from '../config/env';
import { useArea } from '../context/AreaContext';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppNavigation } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import { areaCacheKey, fetchWithCache } from '../services/cache';
import { BORDER, COLORS, SPACING, hardShadow } from '../theme/colors';
import type { SidewalkReport, WalkabilityResponse } from '../types/api';
import { formatDateTime, formatRadius } from '../utils/format';
import { CATEGORY_INFO, PIN_STYLES, STATUS_INFO, legendKindsFor, pinColorFor } from '../utils/labels';
import { isActiveReport } from '../utils/reportRules';

interface AreaData {
  walkability: WalkabilityResponse;
  reports: SidewalkReport[];
}

// Tab Peta hanya menjawab "di mana": peta, titik area, radius, dan angka indeks.
// Penjelasan skor, statistik, dan daftar laporan ada di tab Ringkasan.
export default function MapScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { center, radius, source, setCenter, setRadius, sourceLabel, pointLabel } = useArea();
  const location = useCurrentLocation();
  const [legendVisible, setLegendVisible] = useState(true);
  const [radiusOpen, setRadiusOpen] = useState(false);

  const { data, error, loading, reload } = useRemoteData(
    () =>
      fetchWithCache<AreaData>(
        areaCacheKey('area', center.latitude, center.longitude, radius),
        async () => {
          const query = { lat: center.latitude, lng: center.longitude, radius };
          const [walkability, list] = await Promise.all([
            ApiService.getWalkability(query),
            ApiService.listReports(query),
          ]);
          return { walkability, reports: list.reports };
        },
      ),
    `area:${center.latitude},${center.longitude},${radius}`,
  );

  const activeReports = useMemo(() => (data?.data.reports ?? []).filter(isActiveReport), [data]);
  const legendKinds = legendKindsFor(activeReports);

  const mapMarkers = useMemo(
    () => [
      {
        id: 'center',
        latitude: center.latitude,
        longitude: center.longitude,
        color: PIN_STYLES.center.color,
        title: 'Titik area',
        description: sourceLabel,
      },
      ...activeReports.map((report) => ({
        id: String(report.id),
        latitude: report.lat,
        longitude: report.lng,
        color: pinColorFor(report.category, report.status),
        title: CATEGORY_INFO[report.category].label,
        description: STATUS_INFO[report.status].label,
        tappable: true,
      })),
    ],
    [center, sourceLabel, activeReports],
  );

  const locateMe = async () => {
    const coords = await location.locate();
    if (coords) setCenter(coords, 'gps');
  };

  const openSummary = () => navigation.navigate('Main', { screen: 'Ringkasan' });

  return (
    <View style={styles.container}>
      <View style={styles.mapWrapper}>
        <OsmMap
          style={StyleSheet.absoluteFill}
          view={{ ...center, radius }}
          circle={{ ...center, radius }}
          markers={mapMarkers}
          userLocation={location.status === 'ready' ? location.coords : null}
          onLongPress={(coords) => setCenter(coords, 'map')}
          onMarkerPress={(id) => {
            if (id !== 'center') navigation.navigate('ReportDetail', { reportId: Number(id) });
          }}
          accessibilityLabel="Peta laporan trotoar. Daftar laporan yang sama tersedia di tab Ringkasan."
        />
        <View style={styles.mapActions}>
          <Pressable
            onPress={() => setLegendVisible((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={legendVisible ? 'Sembunyikan legenda peta' : 'Tampilkan legenda peta'}
            style={({ pressed }) => [styles.mapButton, pressed && styles.mapButtonPressed]}
            testID="map-toggle-legend"
          >
            <Ionicons
              name={legendVisible ? 'information-circle' : 'information-circle-outline'}
              size={22}
              color={COLORS.ink}
            />
          </Pressable>
          <Pressable
            onPress={() => setRadiusOpen((prev) => !prev)}
            accessibilityRole="button"
            accessibilityState={{ expanded: radiusOpen }}
            accessibilityLabel={`Radius ${formatRadius(radius)}. Ubah radius area`}
            style={({ pressed }) => [
              styles.mapButton,
              radiusOpen && styles.mapButtonActive,
              pressed && styles.mapButtonPressed,
            ]}
            testID="map-toggle-radius"
          >
            <Ionicons
              name={radiusOpen ? 'radio-button-off-outline' : 'radio-button-on-outline'}
              size={22}
              color={COLORS.ink}
            />
          </Pressable>
        </View>
        {radiusOpen ? (
          <View style={styles.radiusPanel} testID="map-radius-panel">
            <RadiusSlider value={radius} options={RADIUS_OPTIONS} onChange={setRadius} />
          </View>
        ) : null}
        {legendVisible ? (
          <View style={styles.legend}>
            <MapLegend kinds={legendKinds} />
          </View>
        ) : null}
      </View>

      <View style={styles.panel}>
        <View style={styles.controls}>
          <SearchField
            placeholder="Cari lokasi"
            value={source === 'search' ? pointLabel : null}
            onPress={() => navigation.navigate('LocationSearch', { purpose: 'area' })}
            accessibilityHint="Pilih titik area dari nama tempat atau jalan"
            testID="map-search"
          />
          <IconButton
            icon={source === 'gps' ? 'locate' : 'locate-outline'}
            accessibilityLabel="Lokasi saya"
            accessibilityHint="Jadikan lokasi kamu sebagai titik area"
            loading={location.status === 'locating'}
            onPress={() => void locateMe()}
            testID="map-locate"
          />
        </View>
        {location.message ? <Banner tone="warning" message={location.message} /> : null}

        {data?.fromCache ? (
          <Banner
            tone="warning"
            message={`${toApiError(data.error).message} Menampilkan data tersimpan ${formatDateTime(data.savedAt)}.`}
            actionLabel="Muat ulang"
            onAction={reload}
          />
        ) : null}
        {loading && !data ? <LoadingView message="Memuat skor area..." /> : null}
        {error && !data ? <ErrorView message={error.message} onRetry={reload} /> : null}
        {data ? (
          <ScoreCard
            score={data.data.walkability.score}
            label={data.data.walkability.label}
            verifiedReportCount={data.data.walkability.verified_report_count}
            radius={radius}
            detail="link"
            onOpenDetail={openSummary}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  // Warna latar sama dengan latar peta agar tidak ada kilatan putih sebelum tile termuat.
  mapWrapper: { flex: 1, minHeight: 180, backgroundColor: '#E8EEF0' },
  mapActions: { position: 'absolute', top: SPACING.sm, right: SPACING.sm, gap: SPACING.sm },
  mapButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
  // Tombol yang panelnya sedang terbuka tampil tertekan (tanpa bayangan).
  mapButtonActive: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
  mapButtonPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
  // Slider radius vertikal tepat di bawah tombol-tombol peta.
  radiusPanel: { position: 'absolute', top: SPACING.sm + (44 + SPACING.sm) * 2, right: SPACING.sm },
  // Legenda tidak menangkap sentuhan agar peta di bawahnya tetap bisa digeser.
  legend: { position: 'absolute', left: SPACING.sm, bottom: SPACING.xl, pointerEvents: 'none' },
  panel: {
    marginTop: -SPACING.md,
    paddingTop: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: BORDER,
    borderBottomWidth: 0,
    borderColor: COLORS.ink,
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SPACING.md },
});
