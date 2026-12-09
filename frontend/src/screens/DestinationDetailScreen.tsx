import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text } from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import InfoRow from '../components/InfoRow';
import ReportListItem from '../components/ReportListItem';
import ScoreCard from '../components/ScoreCard';
import { ErrorView, LoadingView } from '../components/StateViews';
import { DESTINATION_RADIUS_M } from '../config/env';
import { useArea } from '../context/AreaContext';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppNavigation, AppStackParamList } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import { areaCacheKey, fetchWithCache } from '../services/cache';
import { COLORS, SPACING } from '../theme/colors';
import { formatDateTime, formatDistance, formatRadius } from '../utils/format';
import { distanceMeters, walkingDirectionsUrl } from '../utils/geo';
import { isActiveReport } from '../utils/reportRules';
import { FONT } from '../theme/typography';

type Props = NativeStackScreenProps<AppStackParamList, 'DestinationDetail'>;

export default function DestinationDetailScreen({ route }: Props) {
  const { destination, sourceTitle, groupName, isDemo } = route.params;
  const navigation = useNavigation<AppNavigation>();
  const { center, source } = useArea();
  const point = { latitude: destination.latitude, longitude: destination.longitude };

  const { data, error, loading, refreshing, reload, refresh } = useRemoteData(
    () =>
      fetchWithCache(
        areaCacheKey('destination', point.latitude, point.longitude, DESTINATION_RADIUS_M),
        async () => {
          const query = { lat: point.latitude, lng: point.longitude, radius: DESTINATION_RADIUS_M };
          const [walkability, list] = await Promise.all([
            ApiService.getWalkability(query),
            ApiService.listReports(query),
          ]);
          return { walkability, reports: list.reports.filter(isActiveReport) };
        },
      ),
    `destination:${point.latitude},${point.longitude}`,
  );

  const openDirections = async () => {
    const url = walkingDirectionsUrl(point, source === 'gps' ? center : undefined);
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Tidak dapat membuka peta', 'Pasang Google Maps atau buka tautan dari peramban.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      {isDemo ? (
        <Banner tone="info" message="Tujuan ini data contoh, belum berasal dari API mitra." />
      ) : null}
      <Card title={destination.name} subtitle={`${sourceTitle} · ${groupName}`}>
        {destination.description ? <Text style={styles.description}>{destination.description}</Text> : null}
        {destination.address ? <InfoRow label="Alamat" value={destination.address} /> : null}
        <InfoRow label="Jarak dari titik area" value={formatDistance(distanceMeters(center, point))} />
        <AppButton
          title="Rute jalan kaki (Google Maps)"
          icon="navigate-outline"
          onPress={() => void openDirections()}
          accessibilityHint="Membuka aplikasi peta untuk petunjuk jalan kaki"
        />
        <Text style={styles.note}>
          Rute disusun oleh Google Maps. StepSafe menilai kondisi trotoar di sekitar tujuan, belum
          menilai setiap ruas rute.
        </Text>
      </Card>

      {data?.fromCache ? (
        <Banner
          tone="warning"
          message={`${toApiError(data.error).message} Menampilkan data tersimpan ${formatDateTime(data.savedAt)}.`}
        />
      ) : null}
      {loading && !data ? <LoadingView message="Memeriksa kondisi trotoar di sekitar tujuan..." /> : null}
      {error && !data ? <ErrorView message={error.message} onRetry={reload} /> : null}

      {data ? (
        <>
          <ScoreCard
            title="Kondisi jalan kaki di sekitar tujuan"
            score={data.data.walkability.score}
            label={data.data.walkability.label}
            verifiedReportCount={data.data.walkability.verified_report_count}
            disabilityBarrierCount={data.data.walkability.disability_barrier_count}
            radius={DESTINATION_RADIUS_M}
            environment={data.data.walkability.environment}
          />
          <Card
            title={`Laporan aktif dalam ${formatRadius(DESTINATION_RADIUS_M)}`}
            subtitle="Menunggu verifikasi dan terverifikasi."
          >
            {data.data.reports.length === 0 ? (
              <Text style={styles.note}>Belum ada laporan aktif di sekitar tujuan ini.</Text>
            ) : (
              data.data.reports.map((report) => (
                <ReportListItem
                  key={report.id}
                  report={report}
                  distance={distanceMeters(point, { latitude: report.lat, longitude: report.lng })}
                  onPress={() => navigation.navigate('ReportDetail', { reportId: report.id })}
                />
              ))
            )}
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  description: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.text, lineHeight: 20, marginBottom: SPACING.sm },
  note: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, lineHeight: 18, marginTop: SPACING.sm },
});
