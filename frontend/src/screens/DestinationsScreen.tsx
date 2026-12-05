import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import { LoadingView } from '../components/StateViews';
import { useArea } from '../context/AreaContext';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppNavigation } from '../navigation/types';
import { loadAllSources, loadSource, PARTNER_SOURCES, type SourceResult } from '../services/PartnerService';
import { COLORS, RADIUS, SPACING } from '../theme/colors';
import { formatDateTime, formatDistance } from '../utils/format';
import { distanceMeters } from '../utils/geo';
import { FONT } from '../theme/typography';

function SourceStatus({ result }: { result: SourceResult }) {
  if (result.status === 'live') {
    return (
      <Text style={[styles.status, { color: COLORS.success }]}>
        {result.isDemo ? 'Data contoh' : 'Terhubung'}
      </Text>
    );
  }
  if (result.status === 'cache') {
    return <Text style={[styles.status, { color: COLORS.warning }]}>Data tersimpan</Text>;
  }
  return <Text style={[styles.status, { color: COLORS.danger }]}>Tidak tersedia</Text>;
}

export default function DestinationsScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { center, sourceLabel } = useArea();
  const { data, loading, refreshing, refresh, setData } = useRemoteData(() => loadAllSources(), 'partners');

  const retrySource = async (sourceId: string) => {
    const source = PARTNER_SOURCES.find((item) => item.id === sourceId);
    if (!source || !data) return;
    const result = await loadSource(source);
    setData(data.map((item) => (item.sourceId === sourceId ? result : item)));
  };

  const anyDemo = data?.some((result) => result.isDemo) ?? false;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <Text style={styles.intro}>
        Tujuan dari layanan kelompok mitra. StepSafe menambahkan informasi kondisi trotoar di sekitar
        setiap tujuan.
      </Text>
      {anyDemo ? (
        <Banner
          tone="info"
          message="Data contoh. API kelompok mitra faskes dan wisata belum terhubung, jadi tujuan di bawah belum nyata."
        />
      ) : null}
      <Text style={styles.hint}>Jarak dihitung dari: {sourceLabel}.</Text>

      {loading && !data ? <LoadingView message="Memuat tujuan dari mitra..." /> : null}

      {data?.map((result) => {
        const items = result.items
          .map((item) => ({
            item,
            distance: distanceMeters(center, { latitude: item.latitude, longitude: item.longitude }),
          }))
          .sort((a, b) => a.distance - b.distance);
        return (
          <Card
            key={result.sourceId}
            title={result.title}
            subtitle={`Sumber: ${result.groupName}`}
            right={<SourceStatus result={result} />}
          >
            {result.status === 'cache' ? (
              <Banner
                tone="warning"
                message={`${result.errorMessage ?? ''} Menampilkan data tersimpan ${
                  result.savedAt ? formatDateTime(result.savedAt) : ''
                }.`}
              />
            ) : null}
            {result.status === 'error' ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {result.errorMessage} Tujuan dari mitra lain tetap dapat dipakai.
                </Text>
                <AppButton
                  title="Coba lagi"
                  icon="refresh"
                  variant="outline"
                  compact
                  onPress={() => void retrySource(result.sourceId)}
                />
              </View>
            ) : null}
            {result.status !== 'error' && items.length === 0 ? (
              <Text style={styles.empty}>Mitra belum memiliki tujuan untuk ditampilkan.</Text>
            ) : null}
            {items.map(({ item, distance }) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${formatDistance(distance)}`}
                accessibilityHint="Buka kondisi jalan kaki di sekitar tujuan"
                onPress={() =>
                  navigation.navigate('DestinationDetail', {
                    destination: item,
                    sourceTitle: result.title,
                    groupName: result.groupName,
                    isDemo: result.isDemo,
                  })
                }
              >
                <Ionicons
                  name={item.type === 'faskes' ? 'medkit-outline' : 'image-outline'}
                  size={22}
                  color={COLORS.ink}
                />
                <View style={styles.itemText}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {item.address ? <Text style={styles.itemMeta}>{item.address}</Text> : null}
                </View>
                <Text style={styles.distance}>{formatDistance(distance)}</Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
              </Pressable>
            ))}
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  intro: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.text, lineHeight: 20, marginBottom: SPACING.md },
  hint: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, marginBottom: SPACING.md },
  status: { fontSize: 13, fontFamily: FONT.bold },
  errorBox: { gap: SPACING.sm, marginBottom: SPACING.sm },
  errorText: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.danger, lineHeight: 20 },
  empty: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 56,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  pressed: { opacity: 0.6, borderRadius: RADIUS.sm },
  itemText: { flex: 1 },
  itemName: { fontSize: 15, fontFamily: FONT.bold, color: COLORS.text },
  itemMeta: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted },
  distance: { fontSize: 13, color: COLORS.text, fontFamily: FONT.semibold },
});
