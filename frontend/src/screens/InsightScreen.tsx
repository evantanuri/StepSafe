import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import RadiusSelector from '../components/RadiusSelector';
import ScoreCard from '../components/ScoreCard';
import { ErrorView, LoadingView } from '../components/StateViews';
import { useArea } from '../context/AreaContext';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { useRemoteData } from '../hooks/useRemoteData';
import { ApiService, toApiError } from '../services/ApiService';
import { areaCacheKey, fetchWithCache } from '../services/cache';
import { BORDER, COLORS, SPACING, hardShadow } from '../theme/colors';
import { formatDateTime, formatPercent } from '../utils/format';
import { CATEGORY_INFO } from '../utils/labels';
import { FONT } from '../theme/typography';

export default function InsightScreen() {
  const { center, radius, setCenter, setRadius, sourceLabel, resetToDefault } = useArea();
  const location = useCurrentLocation();

  const { data, error, loading, refreshing, reload, refresh } = useRemoteData(
    () =>
      fetchWithCache(areaCacheKey('insight', center.latitude, center.longitude, radius), () =>
        ApiService.getInsights({ lat: center.latitude, lng: center.longitude, radius }),
      ),
    `insight:${center.latitude},${center.longitude},${radius}`,
  );

  const useMyLocation = async () => {
    const coords = await location.locate();
    if (coords) setCenter(coords, 'gps');
  };

  const insight = data?.data;
  const maxIssueCount = Math.max(1, ...(insight?.dominant_issues.map((issue) => issue.count) ?? [1]));

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <Text style={styles.intro}>
        Ringkasan kondisi trotoar dari laporan berstatus Terverifikasi di sekitar titik area.
      </Text>
      <View style={styles.controls}>
        <AppButton
          title="Lokasi saya"
          icon="locate-outline"
          variant="outline"
          compact
          onPress={useMyLocation}
          loading={location.status === 'locating'}
        />
        <AppButton title="Titik awal" icon="school-outline" variant="ghost" compact onPress={resetToDefault} />
      </View>
      <Text style={styles.hint}>{sourceLabel}. Titik dapat diubah di tab Peta.</Text>
      {location.message ? <Banner tone="warning" message={location.message} /> : null}
      <RadiusSelector value={radius} onChange={setRadius} />

      {data?.fromCache ? (
        <Banner
          tone="warning"
          message={`${toApiError(data.error).message} Menampilkan ringkasan tersimpan ${formatDateTime(data.savedAt)}.`}
          actionLabel="Muat ulang"
          onAction={reload}
        />
      ) : null}
      {error && insight ? <Banner tone="error" message={error.message} /> : null}

      {loading && !insight ? <LoadingView message="Menyusun ringkasan area..." /> : null}
      {error && !insight ? <ErrorView message={error.message} onRetry={reload} /> : null}

      {insight ? (
        <>
          <ScoreCard
            title="Skor area"
            score={insight.walkability_score}
            verifiedReportCount={insight.total_verified_reports}
            radius={insight.radius_m}
            environment={insight.environment}
          />

          <Card title="Statistik laporan terverifikasi">
            <View style={styles.statsRow}>
              <View style={styles.stat} accessible accessibilityLabel={`${insight.total_verified_reports} laporan terverifikasi`}>
                <Text style={styles.statValue}>{insight.total_verified_reports}</Text>
                <Text style={styles.statLabel}>laporan terverifikasi</Text>
              </View>
              <View
                style={styles.stat}
                accessible
                accessibilityLabel={`${formatPercent(insight.disability_barrier_ratio)} hambatan disabilitas`}
              >
                <Text style={styles.statValue}>
                  {insight.total_verified_reports > 0 ? formatPercent(insight.disability_barrier_ratio) : '-'}
                </Text>
                <Text style={styles.statLabel}>adalah hambatan disabilitas</Text>
              </View>
            </View>
          </Card>

          <Card title="Isu dominan" subtitle="Diurutkan dari jumlah laporan terbanyak.">
            {insight.dominant_issues.length === 0 ? (
              <Text style={styles.empty}>
                Belum ada isu terverifikasi di radius ini. Laporan yang masih menunggu verifikasi
                belum dihitung.
              </Text>
            ) : (
              insight.dominant_issues.map((issue) => (
                <View
                  key={issue.category}
                  style={styles.issueRow}
                  accessible
                  accessibilityLabel={`${CATEGORY_INFO[issue.category].label}: ${issue.count} laporan`}
                >
                  <Text style={styles.issueLabel}>{CATEGORY_INFO[issue.category].label}</Text>
                  <View style={styles.issueTrack}>
                    <View
                      style={[
                        styles.issueFill,
                        issue.category === 'good_condition' && styles.issueFillGood,
                        { width: `${(issue.count / maxIssueCount) * 100}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.issueCount}>{issue.count}</Text>
                </View>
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
  intro: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.text, lineHeight: 20, marginBottom: SPACING.md },
  controls: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  hint: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, marginBottom: SPACING.md },
  statsRow: { flexDirection: 'row', gap: SPACING.md },
  stat: {
    flex: 1,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
  statValue: { fontSize: 26, fontFamily: FONT.extrabold, color: COLORS.ink },
  statLabel: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.text, marginTop: 2 },
  empty: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted, lineHeight: 20 },
  issueRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginVertical: 5 },
  issueLabel: { width: 130, fontSize: 14, fontFamily: FONT.regular, color: COLORS.text },
  issueTrack: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.mutedSoft,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  issueFill: { height: '100%', backgroundColor: COLORS.accent },
  issueFillGood: { backgroundColor: COLORS.success },
  issueCount: { width: 28, textAlign: 'right', fontFamily: FONT.bold, color: COLORS.text },
});
