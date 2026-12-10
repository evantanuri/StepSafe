import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Banner from '../components/Banner';
import Card from '../components/Card';
import DominantIssues from '../components/DominantIssues';
import ReportListItem from '../components/ReportListItem';
import ScoreCard from '../components/ScoreCard';
import { EmptyView, ErrorView, LoadingView } from '../components/StateViews';
import { useArea } from '../context/AreaContext';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppNavigation } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import { areaCacheKey, fetchWithCache } from '../services/cache';
import { BORDER, COLORS, SPACING, hardShadow } from '../theme/colors';
import { FONT } from '../theme/typography';
import type { AreaInsightResponse, SidewalkReport, WalkabilityResponse } from '../types/api';
import { formatDateTime, formatPercent, formatRadius } from '../utils/format';
import { distanceMeters } from '../utils/geo';
import { isActiveReport } from '../utils/reportRules';

interface SummaryData {
  walkability: WalkabilityResponse;
  insight: AreaInsightResponse;
  reports: SidewalkReport[];
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Tab Ringkasan menjawab "seperti apa" area yang dipilih di tab Peta: penjelasan skor,
// cuaca, statistik, isu dominan, dan semua laporan. Titik dan radius diatur di tab Peta.
export default function InsightScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { center, radius, pointLabel } = useArea();
  const [showAllStatuses, setShowAllStatuses] = useState(false);

  const { data, error, loading, refreshing, reload, refresh } = useRemoteData(
    () =>
      fetchWithCache<SummaryData>(areaCacheKey('summary', center.latitude, center.longitude, radius), async () => {
        const query = { lat: center.latitude, lng: center.longitude, radius };
        const [walkability, insight, list] = await Promise.all([
          ApiService.getWalkability(query),
          ApiService.getInsights(query),
          ApiService.listReports(query),
        ]);
        return { walkability, insight, reports: list.reports };
      }),
    `summary:${center.latitude},${center.longitude},${radius}`,
  );

  const summary = data?.data;

  const sortedReports = useMemo(
    () =>
      (summary?.reports ?? [])
        .map((report) => ({
          report,
          distance: distanceMeters(center, { latitude: report.lat, longitude: report.lng }),
        }))
        .sort((a, b) => a.distance - b.distance),
    [summary, center],
  );
  const activeReports = sortedReports.filter(({ report }) => isActiveReport(report));
  const visibleReports = showAllStatuses ? sortedReports : activeReports;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={styles.context}>
        <Text style={styles.contextText} testID="insight-area">
          {capitalize(pointLabel)} · radius {formatRadius(radius)}
        </Text>
        <Pressable
          onPress={() => navigation.navigate('Main', { screen: 'Peta' })}
          accessibilityRole="link"
          accessibilityHint="Titik dan radius diatur di tab Peta"
          hitSlop={8}
          testID="insight-change-area"
        >
          <Text style={styles.contextLink}>Ubah di Peta</Text>
        </Pressable>
      </View>

      {data?.fromCache ? (
        <Banner
          tone="warning"
          message={`${toApiError(data.error).message} Menampilkan ringkasan tersimpan ${formatDateTime(data.savedAt)}.`}
          actionLabel="Muat ulang"
          onAction={reload}
        />
      ) : null}
      {error && summary ? <Banner tone="error" message={error.message} /> : null}

      {loading && !summary ? <LoadingView message="Menyusun ringkasan area..." /> : null}
      {error && !summary ? <ErrorView message={error.message} onRetry={reload} /> : null}

      {summary ? (
        <>
          <ScoreCard
            score={summary.walkability.score}
            label={summary.walkability.label}
            verifiedReportCount={summary.walkability.verified_report_count}
            disabilityBarrierCount={summary.walkability.disability_barrier_count}
            radius={radius}
            environment={summary.walkability.environment}
            detail="inline"
          />

          <Card title="Statistik laporan terverifikasi">
            <View style={styles.statsRow}>
              <View
                style={styles.stat}
                accessible
                accessibilityLabel={`${summary.insight.total_verified_reports} laporan terverifikasi`}
              >
                <Text style={styles.statValue}>{summary.insight.total_verified_reports}</Text>
                <Text style={styles.statLabel}>laporan terverifikasi</Text>
              </View>
              <View
                style={styles.stat}
                accessible
                accessibilityLabel={`${formatPercent(summary.insight.disability_barrier_ratio)} hambatan disabilitas`}
              >
                <Text style={styles.statValue}>
                  {summary.insight.total_verified_reports > 0
                    ? formatPercent(summary.insight.disability_barrier_ratio)
                    : '-'}
                </Text>
                <Text style={styles.statLabel}>adalah hambatan disabilitas</Text>
              </View>
            </View>
          </Card>

          <DominantIssues issues={summary.insight.dominant_issues} />

          <View style={styles.listHeader}>
            <Text style={styles.listTitle} accessibilityRole="header">
              Laporan di area ini ({visibleReports.length})
            </Text>
            <Pressable
              onPress={() => setShowAllStatuses((prev) => !prev)}
              accessibilityRole="switch"
              accessibilityState={{ checked: showAllStatuses }}
              accessibilityLabel="Tampilkan semua status laporan"
              style={styles.toggle}
              testID="insight-status-toggle"
            >
              <Text style={styles.toggleText}>{showAllStatuses ? 'Hanya yang aktif' : 'Semua status'}</Text>
            </Pressable>
          </View>
          {visibleReports.length === 0 ? (
            <EmptyView
              icon="footsteps-outline"
              title={showAllStatuses ? 'Belum ada laporan di radius ini' : 'Belum ada laporan aktif di radius ini'}
              message="Kamu bisa menjadi yang pertama melaporkan kondisi trotoar di sini."
              actionLabel="Buat laporan"
              onAction={() => navigation.navigate('Main', { screen: 'Lapor' })}
            />
          ) : (
            visibleReports.map(({ report, distance }) => (
              <ReportListItem
                key={report.id}
                report={report}
                distance={distance}
                onPress={() => navigation.navigate('ReportDetail', { reportId: report.id })}
              />
            ))
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  context: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  contextText: { flex: 1, fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text },
  contextLink: { fontSize: 14, fontFamily: FONT.bold, color: COLORS.primaryDeep, textDecorationLine: 'underline' },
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
