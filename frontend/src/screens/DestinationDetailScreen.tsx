import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import {
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import ChoiceChips from '../components/ChoiceChips';
import FacilityTag from '../components/destinations/FacilityTag';
import ReviewItem from '../components/destinations/ReviewItem';
import SourcePill from '../components/destinations/SourcePill';
import DominantIssues from '../components/DominantIssues';
import ScoreCard from '../components/ScoreCard';
import { ErrorView, LoadingView } from '../components/StateViews';
import TextField from '../components/TextField';
import { DESTINATION_RADIUS_M } from '../config/env';
import { useArea } from '../context/AreaContext';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppStackParamList } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import { areaCacheKey, fetchWithCache } from '../services/cache';
import { loadTripPlan, tripPlanKey } from '../services/IntegrationService';
import { COLORS, SPACING } from '../theme/colors';
import { FONT } from '../theme/typography';
import type { Departure, TravelMode, TripPlanInput } from '../types/integration';
import {
  TRAVEL_MODE_LABELS,
  defaultArrivalTime,
  facilityLabel,
  normalizeArrivalTime,
  tripDate,
  validateArrivalTime,
} from '../utils/destinations';
import { formatDateTime } from '../utils/format';
import { walkingDirectionsUrl, type Coordinates } from '../utils/geo';
import { placeMeta } from '../components/destinations/PlaceRow';

type Props = NativeStackScreenProps<AppStackParamList, 'DestinationDetail'>;

const MODE_OPTIONS = (Object.keys(TRAVEL_MODE_LABELS) as TravelMode[]).map((mode) => ({
  value: mode,
  label: TRAVEL_MODE_LABELS[mode],
}));

function staleMessage(message: string | undefined, savedAt: string | undefined, what: string): string {
  return `${message ?? ''} Menampilkan ${what} tersimpan${savedAt ? ` ${formatDateTime(savedAt)}` : ''}.`;
}

function DepartureBody({ departure, mode }: { departure: Departure; mode: TravelMode }) {
  const rows: [string, number][] = [
    ['Rute', departure.routeMinutes],
    ['Tambahan cuaca', departure.weatherMinutes],
    ['Waktu cadangan', departure.bufferMinutes],
  ];
  return (
    <View testID="departure-result">
      <View
        style={styles.departRow}
        accessible
        accessibilityLabel={`Berangkat pukul ${departure.departAt} agar tiba ${departure.arrivalAt}`}
      >
        <Text style={styles.departTime}>{departure.departAt}</Text>
        <View style={styles.departText}>
          <Text style={styles.departLabel}>Berangkat pukul ini</Text>
          <Text style={styles.caption}>
            agar tiba {departure.arrivalAt} dengan {TRAVEL_MODE_LABELS[mode].toLowerCase()}
          </Text>
        </View>
      </View>
      {rows.map(([label, minutes], index) => (
        <View key={label} style={[styles.minuteRow, index > 0 && styles.minuteDivider]}>
          <Text style={styles.minuteLabel}>{label}</Text>
          <Text style={styles.minuteValue}>{minutes} menit</Text>
        </View>
      ))}
      <View style={[styles.minuteRow, styles.totalRow]}>
        <Text style={styles.totalLabel}>Total perjalanan</Text>
        <Text style={styles.minuteValue}>{departure.totalMinutes} menit</Text>
      </View>
      {departure.isApproximation ? (
        <Text style={styles.caption}>Estimasi motor memakai profil rute mobil.</Text>
      ) : null}
      <Text style={[styles.caption, styles.credit]}>
        Rute: OSRM / © OpenStreetMap contributors · Cuaca: Open-Meteo
      </Text>
    </View>
  );
}

function buildPlanInput(
  destination: Props['route']['params']['destination'],
  origin: Coordinates,
  originLabel: string,
  arrivalTime: string,
  mode: TravelMode,
): TripPlanInput {
  return {
    origin: { lat: origin.latitude, lng: origin.longitude, label: originLabel.slice(0, 120) },
    destination: { lat: destination.latitude, lng: destination.longitude, label: destination.name.slice(0, 120) },
    tempatId: destination.id,
    date: tripDate(arrivalTime, new Date()),
    arrivalTime,
    mode,
  };
}

export default function DestinationDetailScreen({ route }: Props) {
  const { destination, isDemo } = route.params;
  const { center, source, pointLabel: originLabel } = useArea();
  const point = { latitude: destination.latitude, longitude: destination.longitude };
  const scrollRef = useRef<ScrollViewInstance>(null);
  const departureY = useRef(0);

  // Kondisi trotoar dari layanan inti StepSafe, tidak bergantung pada layanan integrasi.
  const area = useRemoteData(
    () =>
      fetchWithCache(
        areaCacheKey('destination', point.latitude, point.longitude, DESTINATION_RADIUS_M),
        async () => {
          const query = { lat: point.latitude, lng: point.longitude, radius: DESTINATION_RADIUS_M };
          const [walkability, insight] = await Promise.all([
            ApiService.getWalkability(query),
            ApiService.getInsights(query),
          ]);
          return { walkability, insight };
        },
      ),
    `destination:${point.latitude},${point.longitude}`,
  );

  // Rencana dihitung saat layar dibuka dengan jam tiba bawaan, lalu hanya saat
  // tombol Hitung ditekan. Mengetik di kolom jam tidak memanggil API.
  const [arrival, setArrival] = useState(() => defaultArrivalTime(new Date()));
  const [mode, setMode] = useState<TravelMode>('walk');
  const [arrivalError, setArrivalError] = useState<string | undefined>();
  const [planInput, setPlanInput] = useState<TripPlanInput>(() =>
    buildPlanInput(destination, center, originLabel, arrival, mode),
  );
  const plan = useRemoteData(() => loadTripPlan(planInput), tripPlanKey(planInput));

  const submitPlan = () => {
    const error = validateArrivalTime(arrival);
    setArrivalError(error);
    if (error) return;
    const normalized = normalizeArrivalTime(arrival) as string;
    setArrival(normalized);
    const next = buildPlanInput(destination, center, originLabel, normalized, mode);
    if (tripPlanKey(next) === tripPlanKey(planInput)) plan.reload();
    else setPlanInput(next);
    scrollRef.current?.scrollTo({ y: Math.max(0, departureY.current - SPACING.lg), animated: true });
  };

  const openDirections = async () => {
    const url = walkingDirectionsUrl(point, source === 'gps' ? center : undefined);
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Tidak dapat membuka peta', 'Pasang Google Maps atau buka tautan dari peramban.');
    }
  };

  const refreshAll = async () => {
    plan.reload();
    await area.refresh();
  };

  const departure = plan.data?.departure;
  const reviews = plan.data?.reviews;
  const meta = [placeMeta(destination), destination.address].filter(Boolean).join(' · ');
  const allFacilities = [
    ...destination.accessibilityFacilities.map((code) => ({ code, accessibility: true })),
    ...destination.generalFacilities.map((code) => ({ code, accessibility: false })),
  ];

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={area.refreshing} onRefresh={refreshAll} />}
    >
      {isDemo ? (
        <Banner tone="info" message="Data contoh. Layanan integrasi belum terhubung, jadi tempat dan jam berangkat belum nyata." />
      ) : null}

      <Card title={destination.name}>
        {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        {allFacilities.length > 0 ? (
          <View style={styles.tags}>
            {allFacilities.map(({ code, accessibility }) => (
              <FacilityTag key={code} label={facilityLabel(code)} accessibility={accessibility} />
            ))}
          </View>
        ) : null}
        {destination.description ? <Text style={styles.description}>{destination.description}</Text> : null}
        <AppButton
          title="Rute jalan kaki (Google Maps)"
          icon="navigate-outline"
          variant="outline"
          onPress={() => void openDirections()}
          accessibilityHint="Membuka aplikasi peta untuk petunjuk jalan kaki"
        />
      </Card>

      <Card title="Rencanakan keberangkatan" subtitle={`Asal: ${originLabel}`}>
        <TextField
          testID="arrival-time"
          label="Jam tiba"
          icon="time-outline"
          value={arrival}
          onChangeText={(text) => {
            setArrival(text);
            setArrivalError(undefined);
          }}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          helper="Format 24 jam, misalnya 08:30."
          error={arrivalError}
          returnKeyType="done"
          onSubmitEditing={submitPlan}
        />
        <Text style={styles.fieldLabel}>Moda</Text>
        <ChoiceChips
          options={MODE_OPTIONS}
          selected={mode}
          onSelect={setMode}
          accessibilityLabel="Moda perjalanan"
          testIDPrefix="travel-mode"
        />
        <View style={styles.submit}>
          <AppButton
            title="Hitung jam berangkat"
            icon="time-outline"
            onPress={submitPlan}
            loading={plan.loading}
            testID="plan-submit"
          />
        </View>
      </Card>

      <View onLayout={(event) => (departureY.current = event.nativeEvent.layout.y)}>
        <Card title="Jam berangkat" right={departure ? <SourcePill view={departure.view} testID="departure-source" /> : null}>
          {plan.loading && !plan.data ? <LoadingView message="Menghitung jam berangkat..." /> : null}
          {departure?.view === 'stale' ? (
            <Banner tone="warning" message={staleMessage(departure.message, departure.savedAt, 'hasil')} />
          ) : null}
          {departure?.view === 'unavailable' ? (
            <View style={styles.block}>
              <Banner
                tone="error"
                message={`${departure.message ?? ''} Jam berangkat belum bisa dihitung. Bagian lain tetap dapat dipakai.`}
                testID="departure-error"
              />
              <AppButton title="Coba lagi" icon="refresh" variant="outline" compact onPress={plan.reload} />
            </View>
          ) : null}
          {departure?.data ? <DepartureBody departure={departure.data} mode={planInput.mode} /> : null}
        </Card>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        Kondisi jalan kaki di sekitar tujuan
      </Text>
      {area.loading && !area.data ? <LoadingView message="Memeriksa kondisi trotoar..." /> : null}
      {area.error && !area.data ? <ErrorView message={area.error.message} onRetry={area.reload} /> : null}
      {area.data?.fromCache ? (
        <Banner
          tone="warning"
          message={`${toApiError(area.data.error).message} Menampilkan data tersimpan ${formatDateTime(area.data.savedAt)}.`}
        />
      ) : null}
      {area.data ? (
        <>
          <ScoreCard
            title="Skor area"
            score={area.data.data.walkability.score}
            label={area.data.data.walkability.label}
            verifiedReportCount={area.data.data.walkability.verified_report_count}
            disabilityBarrierCount={area.data.data.walkability.disability_barrier_count}
            radius={DESTINATION_RADIUS_M}
          />
          <DominantIssues issues={area.data.data.insight.dominant_issues} />
        </>
      ) : null}

      <Card
        title="Ulasan pengguna disabilitas"
        right={reviews ? <SourcePill view={reviews.view} testID="reviews-source" /> : null}
      >
        {plan.loading && !plan.data ? <Text style={styles.muted}>Memuat ulasan...</Text> : null}
        {reviews?.view === 'stale' ? (
          <Banner tone="warning" message={staleMessage(reviews.message, reviews.savedAt, 'ulasan')} />
        ) : null}
        {reviews?.view === 'unavailable' ? (
          <Banner tone="error" message={`${reviews.message ?? ''} Ulasan belum bisa dimuat.`} />
        ) : null}
        {reviews?.data && reviews.data.length === 0 ? (
          <Text style={styles.muted}>Belum ada ulasan dari pengguna disabilitas untuk tempat ini.</Text>
        ) : null}
        {reviews?.data?.map((review) => <ReviewItem key={review.id} review={review} />)}
      </Card>

      <Text style={styles.attribution}>
        Walkability dan laporan trotoar: StepSafe (K01) · Jam berangkat: BerangkatPas (K02) · Data
        kuliner: CuliNear (K02 The Deadliners)
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  meta: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.muted, marginBottom: SPACING.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: SPACING.md },
  description: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.text, marginBottom: SPACING.md },
  fieldLabel: { marginBottom: 6, fontSize: 14, fontFamily: FONT.bold, color: COLORS.text },
  submit: { marginTop: SPACING.lg },
  block: { gap: SPACING.sm },
  departRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.sm },
  departTime: { fontSize: 34, lineHeight: 40, fontFamily: FONT.extrabold, color: COLORS.primaryDeep },
  departText: { flex: 1 },
  departLabel: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
  minuteRow: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm, paddingVertical: 8 },
  minuteDivider: { borderTopWidth: 1, borderTopColor: COLORS.divider },
  totalRow: { borderTopWidth: 2, borderTopColor: COLORS.ink },
  minuteLabel: { flex: 1, fontSize: 14, fontFamily: FONT.regular, color: COLORS.text },
  minuteValue: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
  totalLabel: { flex: 1, fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.muted },
  credit: { marginTop: SPACING.sm },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontFamily: FONT.bold, color: COLORS.text, marginBottom: SPACING.md },
  muted: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.muted },
  attribution: { fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.muted },
});
