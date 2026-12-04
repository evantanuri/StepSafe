import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import InfoRow from '../components/InfoRow';
import { ErrorView, LoadingView } from '../components/StateViews';
import StatusBadge from '../components/StatusBadge';
import { CONSENSUS_THRESHOLD } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppStackParamList } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import { getValidatedReportIds, markReportValidated } from '../services/localValidations';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import type { ValidationAction } from '../types/api';
import { formatCoordinate, formatDateTime } from '../utils/format';
import { ACTION_INFO, CATEGORY_INFO, SEVERITY_LABELS, STATUS_INFO } from '../utils/labels';
import { getConsensusProgress, getValidationAvailability } from '../utils/reportRules';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportDetail'>;
type Feedback = { tone: 'success' | 'error' | 'info'; message: string };

export default function ReportDetailScreen({ route }: Props) {
  const { reportId, justCreated } = route.params;
  const { user } = useAuth();
  const { data: report, error, loading, refreshing, reload, refresh, setData } = useRemoteData(
    () => ApiService.getReport(reportId),
    `report:${reportId}`,
  );
  const [alreadyValidated, setAlreadyValidated] = useState(false);
  const [pendingAction, setPendingAction] = useState<ValidationAction | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(
    justCreated
      ? {
          tone: 'success',
          message: 'Laporan tersimpan di server. Statusnya Menunggu verifikasi dari 2 pengguna lain.',
        }
      : null,
  );

  useEffect(() => {
    if (!user) return;
    let active = true;
    void getValidatedReportIds(user.id).then((ids) => {
      if (active) setAlreadyValidated(ids.includes(reportId));
    });
    return () => {
      active = false;
    };
  }, [user, reportId]);

  const sendValidation = useCallback(
    async (action: ValidationAction) => {
      if (!report || !user) return;
      setPendingAction(action);
      setFeedback(null);
      try {
        const updated = await ApiService.validateReport(report.id, action);
        await markReportValidated(user.id, report.id);
        setAlreadyValidated(true);
        setData(updated);
        const changed = updated.status !== report.status;
        setFeedback({
          tone: 'success',
          message: changed
            ? `Validasi tercatat. Status laporan berubah menjadi ${STATUS_INFO[updated.status].label}.`
            : `Validasi tercatat. Status belum berubah karena belum mencapai ${CONSENSUS_THRESHOLD} akun.`,
        });
      } catch (caught) {
        const apiError = toApiError(caught);
        if (apiError.code === 'ALREADY_VALIDATED') {
          await markReportValidated(user.id, report.id);
          setAlreadyValidated(true);
        }
        if (apiError.code === 'REPORT_EXPIRED') void refresh();
        setFeedback({ tone: 'error', message: apiError.message });
      } finally {
        setPendingAction(null);
      }
    },
    [report, user, setData, refresh],
  );

  const confirmValidation = (action: ValidationAction) => {
    const info = ACTION_INFO[action];
    Alert.alert(
      info.question,
      `${info.consequence}\n\nSatu akun hanya bisa memvalidasi satu kali per laporan.`,
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Kirim', onPress: () => void sendValidation(action) },
      ],
    );
  };

  if (loading && !report) return <LoadingView message="Memuat detail laporan..." />;
  if (!report) {
    return (
      <ErrorView
        message={error?.message ?? 'Laporan tidak dapat dimuat.'}
        onRetry={reload}
      />
    );
  }

  const category = CATEGORY_INFO[report.category];
  const status = STATUS_INFO[report.status];
  const isGood = report.category === 'good_condition';
  const isMine = user?.id === report.reporter_id;
  const availability = getValidationAvailability(report, user?.id, alreadyValidated);
  const point = { latitude: report.lat, longitude: report.lng };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      {feedback ? <Banner tone={feedback.tone} message={feedback.message} testID="detail-feedback" /> : null}
      {error ? <Banner tone="error" message={error.message} actionLabel="Coba lagi" onAction={refresh} /> : null}

      <Card>
        <View style={styles.titleRow}>
          <View style={[styles.icon, isGood && styles.iconGood]}>
            <Ionicons name={category.icon} size={26} color={isGood ? COLORS.success : COLORS.accent} />
          </View>
          <View style={styles.titleText}>
            <Text style={styles.title} accessibilityRole="header">
              {category.label}
            </Text>
            <StatusBadge status={report.status} />
          </View>
        </View>
        <Text style={styles.statusDescription}>{status.description}</Text>
        {report.description ? <Text style={styles.description}>{report.description}</Text> : null}
        <InfoRow
          label="Keparahan"
          value={isGood ? 'Tidak berlaku' : `${report.severity} (${SEVERITY_LABELS[report.severity] ?? '-'})`}
        />
        <InfoRow label="Hambatan disabilitas" value={report.is_disability_barrier ? 'Ya' : 'Tidak'} />
        <InfoRow label="Dilaporkan" value={formatDateTime(report.created_at)} />
        <InfoRow
          label={report.status === 'expired' ? 'Kedaluwarsa sejak' : 'Berlaku hingga'}
          value={formatDateTime(report.expires_at)}
        />
        <InfoRow label="Pelapor" value={isMine ? 'Kamu' : `Pengguna #${report.reporter_id}`} />
      </Card>

      <Card title="Lokasi" subtitle={`${formatCoordinate(report.lat)}, ${formatCoordinate(report.lng)}`}>
        <View style={styles.mapWrapper}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={{ ...point, latitudeDelta: 0.004, longitudeDelta: 0.004 }}
            liteMode
            scrollEnabled={false}
            zoomEnabled={false}
            accessibilityLabel={`Peta lokasi laporan di koordinat ${formatCoordinate(report.lat)}, ${formatCoordinate(report.lng)}`}
          >
            <Marker coordinate={point} title={category.label} />
          </MapView>
        </View>
      </Card>

      <Card
        title="Validasi komunitas"
        subtitle={`Status berubah setelah ${CONSENSUS_THRESHOLD} akun berbeda memilih aksi yang sama.`}
      >
        {getConsensusProgress(report).map((item) => (
          <View key={item.action} style={styles.progressRow}>
            <Text style={styles.progressLabel}>{ACTION_INFO[item.action].label}</Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(item.count / item.threshold, 1) * 100}%` },
                ]}
              />
            </View>
            <Text style={styles.progressCount}>
              {item.count}/{item.threshold}
            </Text>
          </View>
        ))}

        {availability.actions.length > 0 ? (
          <View style={styles.actions}>
            <Text style={styles.actionsTitle}>Bagaimana kondisinya sekarang?</Text>
            {availability.actions.map((action) => (
              <AppButton
                key={action}
                title={ACTION_INFO[action].label}
                icon={ACTION_INFO[action].icon}
                variant={action === 'reject' ? 'outline' : 'primary'}
                onPress={() => confirmValidation(action)}
                loading={pendingAction === action}
                disabled={pendingAction !== null}
                testID={`validate-${action}`}
              />
            ))}
            <Text style={styles.note}>
              Lewati jika kamu tidak melihat langsung kondisi di lokasi.
            </Text>
          </View>
        ) : availability.reason ? (
          <Text style={[styles.note, styles.reason]}>{availability.reason}</Text>
        ) : null}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.sm },
  icon: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FDEEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGood: { backgroundColor: COLORS.successSoft },
  titleText: { flex: 1, gap: 4 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  statusDescription: { fontSize: 13, color: COLORS.muted, marginBottom: SPACING.sm, lineHeight: 18 },
  description: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 21,
    backgroundColor: COLORS.mutedSoft,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
  },
  mapWrapper: { borderRadius: RADIUS.md, overflow: 'hidden' },
  map: { height: 160, width: '100%' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginVertical: 4 },
  progressLabel: { width: 110, fontSize: 14, color: COLORS.text },
  progressTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: COLORS.mutedSoft, overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: COLORS.primary },
  progressCount: { width: 32, textAlign: 'right', fontSize: 14, fontWeight: '700', color: COLORS.text },
  actions: { marginTop: SPACING.md, gap: SPACING.sm },
  actionsTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  note: { fontSize: 13, color: COLORS.muted, lineHeight: 18 },
  reason: { marginTop: SPACING.md },
});
