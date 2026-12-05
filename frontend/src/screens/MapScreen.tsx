import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import BottomSheet from '../components/BottomSheet';
import MapLegend from '../components/MapLegend';
import OsmMap from '../components/OsmMap';
import RadiusSelector from '../components/RadiusSelector';
import ReportListItem from '../components/ReportListItem';
import ScoreCard from '../components/ScoreCard';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { useArea } from '../context/AreaContext';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppNavigation } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import { areaCacheKey, fetchWithCache } from '../services/cache';
import { BORDER, COLORS, SPACING, hardShadow } from '../theme/colors';
import type { SidewalkReport, WalkabilityResponse } from '../types/api';
import { formatDateTime } from '../utils/format';
import { distanceMeters } from '../utils/geo';
import { CATEGORY_INFO, PIN_STYLES, STATUS_INFO, legendKindsFor, pinColorFor } from '../utils/labels';
import { sheetSnapPoints } from '../utils/layout';
import { isActiveReport } from '../utils/reportRules';
import { FONT } from '../theme/typography';

interface AreaData {
  walkability: WalkabilityResponse;
  reports: SidewalkReport[];
}

export default function MapScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { center, radius, setCenter, setRadius, sourceLabel, resetToDefault } = useArea();
  const location = useCurrentLocation();
  const [showAllStatuses, setShowAllStatuses] = useState(false);
  const [legendVisible, setLegendVisible] = useState(true);
  // Daftar di bawah peta adalah lembar yang bisa ditarik: 0 = layar penuh tanpa peta,
  // 1 = posisi awal, 2 = rendah (peta diperbesar).
  const [sheetIndex, setSheetIndex] = useState(1);
  const { height: windowHeight } = useWindowDimensions();
  const [containerHeight, setContainerHeight] = useState(0);
  const available = containerHeight || windowHeight;
  const sheetPoints = sheetSnapPoints(available, windowHeight);
  const mapExpanded = sheetIndex === 2;
  const mapHeight = mapExpanded ? sheetPoints[2] : sheetPoints[1];

  const { data, error, loading, refreshing, reload, refresh } = useRemoteData(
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

  const sortedReports = useMemo(() => {
    const reports = data?.data.reports ?? [];
    return reports
      .map((report) => ({
        report,
        distance: distanceMeters(center, { latitude: report.lat, longitude: report.lng }),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [data, center]);

  const activeCount = sortedReports.filter(({ report }) => isActiveReport(report)).length;
  const visibleReports = useMemo(
    () =>
      showAllStatuses
        ? sortedReports
        : sortedReports.filter(({ report }) => isActiveReport(report)),
    [showAllStatuses, sortedReports],
  );
  const legendKinds = legendKindsFor(visibleReports.map(({ report }) => report));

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
      ...visibleReports.map(({ report }) => ({
        id: String(report.id),
        latitude: report.lat,
        longitude: report.lng,
        color: pinColorFor(report.category, report.status),
        title: CATEGORY_INFO[report.category].label,
        description: STATUS_INFO[report.status].label,
        tappable: true,
      })),
    ],
    [center, sourceLabel, visibleReports],
  );

  const useMyLocation = async () => {
    const coords = await location.locate();
    if (coords) setCenter(coords, 'gps');
  };

  const openReport = (reportId: number) => navigation.navigate('ReportDetail', { reportId });

  const header = (
    <View>
      <View style={styles.controls}>
        <AppButton
          title="Lokasi saya"
          icon="locate-outline"
          onPress={useMyLocation}
          loading={location.status === 'locating'}
          compact
          variant="outline"
        />
        <AppButton title="Titik awal" icon="school-outline" onPress={resetToDefault} compact variant="ghost" />
      </View>
      <Text style={styles.hint}>
        {sourceLabel}. Tahan lama pada peta untuk memilih titik lain.
      </Text>
      {location.message ? <Banner tone="warning" message={location.message} /> : null}
      <RadiusSelector value={radius} onChange={setRadius} />

      {data?.fromCache ? (
        <Banner
          tone="warning"
          message={`${toApiError(data.error).message} Menampilkan data tersimpan ${formatDateTime(data.savedAt)}.`}
          actionLabel="Muat ulang"
          onAction={reload}
        />
      ) : null}
      {error && data ? (
        <Banner tone="error" message={error.message} actionLabel="Coba lagi" onAction={reload} />
      ) : null}

      {data ? (
        <ScoreCard
          score={data.data.walkability.score}
          label={data.data.walkability.label}
          verifiedReportCount={data.data.walkability.verified_report_count}
          disabilityBarrierCount={data.data.walkability.disability_barrier_count}
          radius={radius}
          environment={data.data.walkability.environment}
        />
      ) : null}

      {data ? (
        <View style={styles.listHeader}>
          <Text style={styles.listTitle} accessibilityRole="header">
            Laporan di area ini ({showAllStatuses ? sortedReports.length : activeCount})
          </Text>
          <Pressable
            onPress={() => setShowAllStatuses((prev) => !prev)}
            accessibilityRole="switch"
            accessibilityState={{ checked: showAllStatuses }}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>
              {showAllStatuses ? 'Hanya yang aktif' : 'Semua status'}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <View
      style={styles.container}
      onLayout={(event) => setContainerHeight(event.nativeEvent.layout.height)}
    >
      <View
        style={[styles.mapWrapper, { height: mapHeight }]}
        importantForAccessibility={sheetIndex === 0 ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={sheetIndex === 0}
      >
        <OsmMap
          style={StyleSheet.absoluteFill}
          view={{ ...center, radius }}
          circle={{ ...center, radius }}
          markers={mapMarkers}
          userLocation={location.status === 'ready' ? location.coords : null}
          onLongPress={(coords) => setCenter(coords, 'map')}
          onMarkerPress={(id) => {
            if (id !== 'center') openReport(Number(id));
          }}
          accessibilityLabel="Peta laporan trotoar. Informasi yang sama tersedia pada daftar di bawah peta."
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
            onPress={() => setSheetIndex((prev) => (prev === 2 ? 1 : 2))}
            accessibilityRole="button"
            accessibilityLabel={mapExpanded ? 'Perkecil peta' : 'Perbesar peta'}
            style={({ pressed }) => [styles.mapButton, pressed && styles.mapButtonPressed]}
            testID="map-toggle-size"
          >
            <Ionicons
              name={mapExpanded ? 'contract-outline' : 'expand-outline'}
              size={22}
              color={COLORS.ink}
            />
          </Pressable>
        </View>
        {legendVisible ? (
          <View style={styles.legend}>
            <MapLegend kinds={legendKinds} />
          </View>
        ) : null}
      </View>

      <BottomSheet
        snapPoints={sheetPoints}
        index={sheetIndex}
        onIndexChange={setSheetIndex}
        handleLabel={
          sheetIndex === 0 ? 'Daftar layar penuh. Ketuk untuk menampilkan peta' : 'Ketuk untuk menampilkan daftar layar penuh'
        }
        testID="map-sheet"
      >
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={data ? visibleReports : []}
        keyExtractor={({ report }) => String(report.id)}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <ReportListItem
            report={item.report}
            distance={item.distance}
            onPress={() => openReport(item.report.id)}
          />
        )}
        ListEmptyComponent={
          loading && !data ? (
            <LoadingView message="Memuat skor dan laporan area..." />
          ) : error && !data ? (
            <ErrorView message={error.message} onRetry={reload} />
          ) : (
            <EmptyView
              icon="footsteps-outline"
              title={showAllStatuses ? 'Belum ada laporan di radius ini' : 'Belum ada laporan aktif di radius ini'}
              message="Kamu bisa menjadi yang pertama melaporkan kondisi trotoar di sini."
              actionLabel="Buat laporan"
              onAction={() => navigation.navigate('Main', { screen: 'Lapor' })}
            />
          )
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  // Warna latar sama dengan latar peta agar tidak ada celah saat peta mengecil di bawah lembar.
  container: { flex: 1, backgroundColor: '#E8EEF0' },
  mapWrapper: { width: '100%' },
  mapActions: { position: 'absolute', top: SPACING.sm, right: SPACING.sm, gap: SPACING.sm },
  mapButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
  mapButtonPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
  // Legenda tidak menangkap sentuhan agar peta di bawahnya tetap bisa digeser.
  legend: { position: 'absolute', left: SPACING.sm, bottom: SPACING.sm, pointerEvents: 'none' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs, paddingBottom: SPACING.xl * 2 },
  controls: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  hint: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, marginBottom: SPACING.md },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  listTitle: { fontSize: 16, fontFamily: FONT.bold, color: COLORS.text, flex: 1 },
  toggle: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 },
  toggleText: { color: COLORS.primaryDeep, fontFamily: FONT.bold, textDecorationLine: 'underline' },
});
