import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import AppButton from '../components/AppButton';
import IconButton from '../components/IconButton';
import SearchField from '../components/SearchField';
import Banner from '../components/Banner';
import Card from '../components/Card';
import ChoiceChips from '../components/ChoiceChips';
import OsmMap from '../components/OsmMap';
import TextField from '../components/TextField';
import { DESCRIPTION_MAX_LENGTH, REPORT_TTL_DAYS } from '../config/env';
import { useArea } from '../context/AreaContext';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { useForm } from '../hooks/useForm';
import type { AppNavigation } from '../navigation/types';
import { ApiService, toApiError } from '../services/ApiService';
import {
  clearReportDraft,
  isDraftEmpty,
  loadReportDraft,
  saveReportDraft,
} from '../services/reportDraft';
import { setPlacePickHandler } from '../services/placePicker';
import { COLORS, SPACING } from '../theme/colors';
import { REPORT_CATEGORIES, type ReportCategory } from '../types/api';
import { formatCoordinate } from '../utils/format';
import type { Coordinates } from '../utils/geo';
import { CATEGORY_INFO, PIN_STYLES, SEVERITY_LABELS } from '../utils/labels';
import {
  hasErrors,
  parseCoordinate,
  toCreateReportPayload,
  validateReport,
  type ReportFormValues,
} from '../utils/validators';
import { FONT } from '../theme/typography';
import type { MapViewSpec } from '../components/osm/mapHtml';

const EMPTY_FORM: ReportFormValues = {
  latitude: '',
  longitude: '',
  category: null,
  severity: null,
  isDisabilityBarrier: false,
  description: '',
};

const toCategoryOption = (category: ReportCategory) => ({
  value: category,
  label: CATEGORY_INFO[category].label,
  icon: CATEGORY_INFO[category].icon,
});

// "Kondisi baik" adalah laporan positif, jadi dipisah dari kategori hambatan.
const PROBLEM_OPTIONS = REPORT_CATEGORIES.filter((category) => category !== 'good_condition').map(toCategoryOption);
const GOOD_OPTIONS = [toCategoryOption('good_condition')];

const SEVERITY_OPTIONS = [1, 2, 3, 4, 5].map((level) => ({
  value: level,
  label: `${level} ${SEVERITY_LABELS[level]}`,
}));

type SubmitMessage = { tone: 'error' | 'warning'; message: string };

function toPoint(values: ReportFormValues): Coordinates | null {
  const latitude = parseCoordinate(values.latitude);
  const longitude = parseCoordinate(values.longitude);
  if (latitude === null || longitude === null) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

export default function ReportFormScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { center } = useArea();
  const { locate, status: locationStatus, message: locationMessage } = useCurrentLocation();
  const { values, errors, setField, setValues, submit } = useForm(EMPTY_FORM, validateReport);
  const [ready, setReady] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<SubmitMessage | null>(null);
  // Scroll halaman berhenti selama jari ada di peta, agar peta bisa digeser dan di-zoom.
  const [mapTouched, setMapTouched] = useState(false);
  // Saat titik dipindah dengan mengetuk peta, tampilan peta dibiarkan (tidak ditarik ke
  // titik baru dan zoom tidak direset). Diisi ulang null saat titik datang dari GPS atau kolom.
  const [frozenView, setFrozenView] = useState<MapViewSpec | null>(null);
  // Nama tempat jika titik laporan dipilih lewat pencarian; dikosongkan saat titik diubah cara lain.
  const [placeName, setPlaceName] = useState<string | null>(null);

  const applyCoords = useCallback(
    (coords: Coordinates, fromSearch: string | null = null) => {
      setField('latitude', formatCoordinate(coords.latitude));
      setField('longitude', formatCoordinate(coords.longitude));
      setPlaceName(fromSearch);
    },
    [setField],
  );

  const openPlaceSearch = () => {
    setPlacePickHandler((place) => {
      setFrozenView(null);
      applyCoords({ latitude: place.latitude, longitude: place.longitude }, place.name);
      setLocationNote('Titik diisi dari pencarian. Ketuk peta kecil untuk menyesuaikan posisi tepatnya.');
    });
    navigation.navigate('LocationSearch', { purpose: 'report' });
  };

  const fillFromGps = useCallback(async () => {
    const coords = await locate();
    if (coords) {
      applyCoords(coords);
      setLocationNote('Titik diisi dari GPS. Pastikan titik sesuai lokasi kondisi trotoar.');
    }
    return coords;
  }, [locate, applyCoords]);

  const fillFromArea = useCallback(() => {
    applyCoords(center);
    setLocationNote('Titik diisi dari area yang sedang dilihat di tab Peta.');
  }, [applyCoords, center]);

  // Saat pertama dibuka: pulihkan draf, lalu isi koordinat dari GPS jika belum ada.
  useEffect(() => {
    let active = true;
    (async () => {
      const draft = await loadReportDraft();
      if (!active) return;
      const hasDraft = draft !== null && !isDraftEmpty(draft);
      if (hasDraft) {
        setValues(draft);
        setRestoredDraft(true);
      }
      setReady(true);
      const hasDraftCoords = hasDraft && draft.latitude !== '' && draft.longitude !== '';
      if (!hasDraftCoords) {
        const coords = await fillFromGps();
        if (active && !coords) {
          fillFromArea();
          setLocationNote(
            'Lokasi perangkat tidak tersedia, jadi titik diisi dari area tab Peta. Ketuk peta kecil atau ubah koordinat bila perlu.',
          );
        }
      }
    })();
    return () => {
      active = false;
    };
    // Hanya sekali saat layar dibuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simpan draf otomatis setiap isian berubah.
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setTimeout(() => void saveReportDraft(values), 400);
    return () => clearTimeout(timer);
  }, [values, ready]);

  const selectCategory = (category: ReportCategory) => {
    const wasGoodCondition = values.category === 'good_condition';
    setField('category', category);
    if (category === 'good_condition') {
      // Backend tetap mewajibkan severity; nilainya tidak dipakai untuk kondisi baik.
      setField('severity', 1);
      setField('isDisabilityBarrier', false);
    } else if (wasGoodCondition) {
      setField('severity', null);
    }
  };

  const discardDraft = async () => {
    await clearReportDraft();
    setValues({ ...EMPTY_FORM, latitude: values.latitude, longitude: values.longitude });
    setRestoredDraft(false);
  };

  const sendReport = async (formValues: ReportFormValues) => {
    setSubmitting(true);
    setSubmitMessage(null);
    try {
      const created = await ApiService.createReport(toCreateReportPayload(formValues));
      await clearReportDraft();
      setValues({ ...EMPTY_FORM, latitude: formValues.latitude, longitude: formValues.longitude });
      setRestoredDraft(false);
      navigation.navigate('ReportDetail', { reportId: created.id, justCreated: true });
    } catch (caught) {
      const error = toApiError(caught);
      if (error.code === 'TIMEOUT') {
        setSubmitMessage({
          tone: 'warning',
          message:
            'Status pengiriman belum dapat dipastikan. Periksa daftar laporan di tab Peta sebelum mengirim ulang agar tidak tercatat dua kali.',
        });
      } else if (error.isNetworkProblem || error.code === 'SERVICE_UNAVAILABLE') {
        setSubmitMessage({
          tone: 'warning',
          message: `${error.message} Laporan belum terkirim. Isian tetap tersimpan sebagai draf.`,
        });
      } else {
        setSubmitMessage({ tone: 'error', message: error.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = submit((formValues) => {
    const payload = toCreateReportPayload(formValues);
    const isGood = payload.category === 'good_condition';
    const summary = [
      CATEGORY_INFO[payload.category].label,
      isGood ? null : `Keparahan ${payload.severity} (${SEVERITY_LABELS[payload.severity]})`,
      payload.is_disability_barrier ? 'Hambatan disabilitas' : null,
      `Titik ${formatCoordinate(payload.lat)}, ${formatCoordinate(payload.lng)}`,
      `Status awal: Menunggu verifikasi. Berlaku ${REPORT_TTL_DAYS} hari.`,
    ]
      .filter(Boolean)
      .join('\n');
    Alert.alert('Kirim laporan ini?', summary, [
      { text: 'Periksa lagi', style: 'cancel' },
      { text: 'Kirim', onPress: () => void sendReport(formValues) },
    ]);
  });

  const point = toPoint(values);
  const liveView: MapViewSpec = point ? { ...point, zoom: 17 } : { ...center, radius: 300 };
  const mapView = frozenView ?? liveView;
  const isGoodCondition = values.category === 'good_condition';

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!mapTouched}
      >
        {restoredDraft ? (
          <Banner
            tone="info"
            message="Draf laporan sebelumnya dipulihkan."
            actionLabel="Hapus draf"
            onAction={() => void discardDraft()}
          />
        ) : null}
        {submitMessage ? <Banner tone={submitMessage.tone} message={submitMessage.message} testID="report-submit-message" /> : null}
        {hasErrors(errors) ? (
          <Banner tone="error" message="Periksa isian yang ditandai merah sebelum mengirim." />
        ) : null}

        <Card title="1. Lokasi kondisi" subtitle="Geser dan zoom peta untuk mencari lokasi, lalu ketuk untuk memindahkan titik.">
          <View style={styles.mapWrapper}>
            <OsmMap
              style={styles.miniMap}
              view={mapView}
              onTouchActiveChange={setMapTouched}
              markers={
                point
                  ? [{ id: 'report-point', ...point, color: PIN_STYLES.pending.color, title: 'Titik laporan' }]
                  : []
              }
              onPress={(coords) => {
                setFrozenView(mapView);
                applyCoords(coords);
                setLocationNote('Titik dipindahkan lewat peta.');
              }}
              accessibilityLabel="Peta kecil titik laporan. Koordinat juga dapat diisi pada kolom di bawah."
            />
          </View>
          {locationMessage ? <Banner tone="warning" message={locationMessage} /> : null}
          {locationNote ? <Text style={styles.note}>{locationNote}</Text> : null}
          <View style={styles.row}>
            <SearchField
              placeholder="Cari lokasi laporan"
              value={placeName}
              onPress={openPlaceSearch}
              accessibilityHint="Isi titik laporan dari nama tempat atau jalan. Titik area di tab Peta tidak berubah."
              testID="report-search"
            />
            <IconButton
              icon="locate-outline"
              accessibilityLabel="Lokasi saya"
              accessibilityHint="Isi titik laporan dari GPS"
              loading={locationStatus === 'locating'}
              onPress={() => {
                setFrozenView(null);
                void fillFromGps();
              }}
              testID="report-locate"
            />
          </View>
          <View style={styles.coordRow}>
            <View style={styles.coordField}>
              <TextField
                label="Lintang"
                value={values.latitude}
                onChangeText={(text) => {
                  setFrozenView(null);
                  setPlaceName(null);
                  setField('latitude', text);
                }}
                error={errors.latitude}
                keyboardType="numbers-and-punctuation"
                placeholder="-6.89150"
                testID="report-latitude"
              />
            </View>
            <View style={styles.coordField}>
              <TextField
                label="Bujur"
                value={values.longitude}
                onChangeText={(text) => {
                  setFrozenView(null);
                  setPlaceName(null);
                  setField('longitude', text);
                }}
                error={errors.longitude}
                keyboardType="numbers-and-punctuation"
                placeholder="107.61070"
                testID="report-longitude"
              />
            </View>
          </View>
        </Card>

        <Card title="2. Kondisi trotoar">
          <Text style={styles.label}>Kategori</Text>
          <ChoiceChips
            accessibilityLabel="Kategori hambatan trotoar"
            options={PROBLEM_OPTIONS}
            selected={values.category}
            onSelect={selectCategory}
            testIDPrefix="category"
          />
          <Text style={styles.goodHint}>Tidak ada masalah?</Text>
          <ChoiceChips
            accessibilityLabel="Laporkan kondisi trotoar baik"
            options={GOOD_OPTIONS}
            selected={values.category}
            onSelect={selectCategory}
            testIDPrefix="category"
            tone="success"
          />
          {errors.category ? <Text style={styles.error}>{errors.category}</Text> : null}

          <Text style={[styles.label, styles.spaced]}>Tingkat keparahan</Text>
          {isGoodCondition ? (
            <Text style={styles.note}>Tidak dipakai untuk laporan kondisi baik.</Text>
          ) : (
            <ChoiceChips
              accessibilityLabel="Tingkat keparahan 1 sampai 5"
              options={SEVERITY_OPTIONS}
              selected={values.severity}
              onSelect={(level) => setField('severity', level)}
              testIDPrefix="severity"
            />
          )}
          {errors.severity ? <Text style={styles.error}>{errors.severity}</Text> : null}

          <Pressable
            style={styles.switchRow}
            onPress={() => !isGoodCondition && setField('isDisabilityBarrier', !values.isDisabilityBarrier)}
            accessibilityRole="switch"
            accessibilityState={{ checked: values.isDisabilityBarrier, disabled: isGoodCondition }}
            accessibilityLabel="Hambatan disabilitas"
            disabled={isGoodCondition}
          >
            <View style={styles.switchText}>
              <Text style={styles.label}>Hambatan disabilitas</Text>
              <Text style={styles.note}>
                Menyulitkan pengguna kursi roda, tunanetra, atau disabilitas lain. Penalti skor 1,5
                kali.
              </Text>
            </View>
            <Switch
              value={values.isDisabilityBarrier}
              onValueChange={(next) => setField('isDisabilityBarrier', next)}
              disabled={isGoodCondition}
              trackColor={{ true: COLORS.primary, false: COLORS.divider }}
              testID="report-disability"
            />
          </Pressable>
        </Card>

        <Card title="3. Catatan (opsional)">
          <TextField
            label="Deskripsi"
            value={values.description}
            onChangeText={(text) => setField('description', text)}
            error={errors.description}
            multiline
            maxLengthHint={DESCRIPTION_MAX_LENGTH}
            placeholder="Contoh: paving berlubang di depan halte, licin saat hujan."
            testID="report-description"
          />
        </Card>

        <AppButton
          title="Tinjau dan kirim"
          icon="send-outline"
          onPress={onSubmit}
          loading={submitting}
          testID="report-submit"
        />
        <Text style={styles.footnote}>
          Laporan baru berstatus Menunggu verifikasi sampai 2 pengguna lain mengonfirmasi.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  mapWrapper: { borderRadius: 12, overflow: 'hidden', marginBottom: SPACING.sm, borderWidth: 2, borderColor: COLORS.ink },
  miniMap: { height: 190, width: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: SPACING.sm },
  coordRow: { flexDirection: 'row', gap: SPACING.sm },
  coordField: { flex: 1 },
  label: { fontSize: 14, fontFamily: FONT.semibold, color: COLORS.text, marginBottom: 6 },
  goodHint: { marginTop: SPACING.md, marginBottom: 6, fontSize: 13, fontFamily: FONT.medium, color: COLORS.muted },
  spaced: { marginTop: SPACING.md },
  note: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, lineHeight: 18, marginBottom: 4 },
  error: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.danger, marginTop: 4 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.md,
    minHeight: 56,
  },
  switchText: { flex: 1 },
  footnote: { marginTop: SPACING.sm, fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, textAlign: 'center' },
});
