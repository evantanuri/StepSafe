import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import FilterSheet from '../components/destinations/FilterSheet';
import PlaceRow from '../components/destinations/PlaceRow';
import SourcePill from '../components/destinations/SourcePill';
import { LoadingView } from '../components/StateViews';
import { useArea } from '../context/AreaContext';
import { useRemoteData } from '../hooks/useRemoteData';
import type { AppNavigation } from '../navigation/types';
import { loadDestinations } from '../services/IntegrationService';
import { BORDER, COLORS, RADIUS, SPACING, hardShadow } from '../theme/colors';
import { FONT } from '../theme/typography';
import {
  EMPTY_FILTER,
  activeFilterCount,
  filterDestinations,
  type DestinationFilter,
} from '../utils/destinations';
import { formatDateTime } from '../utils/format';

export default function DestinationsScreen() {
  const navigation = useNavigation<AppNavigation>();
  const { center, pointLabel } = useArea();
  const { data, loading, refreshing, refresh, reload } = useRemoteData(() => loadDestinations(), 'destinations');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DestinationFilter>(EMPTY_FILTER);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);

  const outcome = data?.destinations;
  const results = useMemo(
    () => (outcome?.data ? filterDestinations(outcome.data, center, filter, query) : []),
    [outcome, center, filter, query],
  );
  const filterCount = activeFilterCount(filter);
  const narrowed = filterCount > 0 || query.trim() !== '';

  const openFilter = () => {
    setSheetKey((key) => key + 1);
    setSheetOpen(true);
  };

  const resetFilters = () => {
    setFilter(EMPTY_FILTER);
    setQuery('');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {data?.isDemo ? (
          <Banner
            tone="info"
            message="Data contoh. Layanan integrasi belum terhubung, jadi tempat di bawah belum nyata."
          />
        ) : null}

        <View style={styles.searchRow}>
          <View style={styles.searchField}>
            <Ionicons name="search" size={20} color={COLORS.muted} />
            <TextInput
              testID="destination-search"
              value={query}
              onChangeText={setQuery}
              placeholder="Cari tempat makan"
              placeholderTextColor={COLORS.placeholder}
              style={styles.searchInput}
              returnKeyType="search"
              accessibilityLabel="Cari tempat makan"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Hapus pencarian">
                <Ionicons name="close-circle" size={20} color={COLORS.muted} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            testID="destination-filter-button"
            onPress={openFilter}
            accessibilityRole="button"
            accessibilityLabel={filterCount > 0 ? `Filter, ${filterCount} aktif` : 'Filter'}
            style={({ pressed }) => [styles.filterButton, pressed && styles.filterPressed]}
          >
            <Ionicons name="options-outline" size={22} color={COLORS.ink} />
            {filterCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{filterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        <View style={styles.hintRow}>
          <Ionicons name="locate" size={16} color={COLORS.ink} />
          <Text style={styles.hint}>Jarak dari {pointLabel}</Text>
        </View>

        {loading && !data ? <LoadingView message="Memuat tempat dari CuliNear..." /> : null}

        {outcome ? (
          <Card title="Kuliner ramah akses" right={<SourcePill view={outcome.view} testID="destinations-source" />}>
            {outcome.view === 'stale' ? (
              <Banner
                tone="warning"
                message={`${outcome.message ?? ''} Menampilkan data tersimpan ${
                  outcome.savedAt ? formatDateTime(outcome.savedAt) : ''
                }.`}
              />
            ) : null}
            {outcome.view === 'unavailable' ? (
              <View style={styles.block}>
                <Banner tone="error" message={`${outcome.message ?? ''} Fitur lain tetap dapat dipakai.`} />
                <AppButton title="Coba lagi" icon="refresh" variant="outline" compact onPress={reload} />
              </View>
            ) : null}
            {outcome.data && results.length === 0 ? (
              <View style={styles.block}>
                <Text style={styles.empty}>
                  {narrowed
                    ? 'Tidak ada tempat yang cocok dengan pencarian atau filter.'
                    : 'CuliNear belum memiliki tempat untuk ditampilkan.'}
                </Text>
                {narrowed ? (
                  <AppButton
                    title="Atur ulang filter"
                    variant="outline"
                    compact
                    onPress={resetFilters}
                    testID="destination-reset"
                  />
                ) : null}
              </View>
            ) : null}
            {results.map(({ destination, distanceM }) => (
              <PlaceRow
                key={destination.id}
                destination={destination}
                distanceM={distanceM}
                onPress={() =>
                  navigation.navigate('DestinationDetail', { destination, isDemo: data?.isDemo ?? false })
                }
              />
            ))}
          </Card>
        ) : null}

        {outcome?.data ? (
          <Text style={styles.attribution}>
            Data kuliner: CuliNear (K02 The Deadliners).
            {outcome.savedAt ? ` Diperbarui ${formatDateTime(outcome.savedAt)}.` : ''}
          </Text>
        ) : null}
      </ScrollView>

      {sheetOpen ? (
        <FilterSheet
          key={sheetKey}
          visible
          initial={filter}
          onApply={setFilter}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SPACING.md },
  searchField: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.card,
  },
  searchInput: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: FONT.regular, color: COLORS.text, paddingVertical: 0 },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(2),
  },
  filterPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, fontFamily: FONT.bold, color: COLORS.onDark },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.md },
  hint: { fontSize: 12, fontFamily: FONT.semibold, color: COLORS.text },
  block: { gap: SPACING.sm, marginBottom: SPACING.sm },
  empty: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.muted },
  attribution: { fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.muted },
});
