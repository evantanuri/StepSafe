import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import { DEFAULT_CENTER } from '../config/env';
import { useArea } from '../context/AreaContext';
import type { AppNavigation, AppStackParamList } from '../navigation/types';
import { MIN_QUERY_LENGTH, normalizeQuery, searchPlaces, type PlaceResult } from '../services/GeocodingService';
import { takePlacePickHandler } from '../services/placePicker';
import { BORDER, COLORS, RADIUS, SPACING } from '../theme/colors';
import { FONT } from '../theme/typography';

type SearchState =
  | { status: 'idle' }
  | { status: 'loading'; query: string }
  | { status: 'done'; query: string; results: PlaceResult[] }
  | { status: 'error'; query: string; message: string };

/**
 * Cari titik area dengan nama tempat. Permintaan hanya dikirim saat tombol Cari
 * ditekan (kebijakan Nominatim melarang autocomplete).
 */
export default function LocationSearchScreen() {
  const navigation = useNavigation<AppNavigation>();
  const route = useRoute<RouteProp<AppStackParamList, 'LocationSearch'>>();
  const purpose = route.params?.purpose ?? 'area';
  const { setCenter, resetToDefault } = useArea();
  const [query, setQuery] = useState('');
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const tooShort = normalizeQuery(query).length < MIN_QUERY_LENGTH;

  const runSearch = async () => {
    if (tooShort || state.status === 'loading') return;
    const submitted = query.trim();
    setState({ status: 'loading', query: submitted });
    try {
      const results = await searchPlaces(submitted);
      setState({ status: 'done', query: submitted, results });
    } catch (error) {
      setState({
        status: 'error',
        query: submitted,
        message: error instanceof Error ? error.message : 'Pencarian lokasi gagal.',
      });
    }
  };

  const choose = (place: PlaceResult) => {
    if (purpose === 'report') {
      // Hanya titik laporan yang berubah; titik area di tab Peta tetap.
      takePlacePickHandler()?.(place);
    } else {
      setCenter({ latitude: place.latitude, longitude: place.longitude }, 'search', place.name);
    }
    navigation.goBack();
  };

  const chooseDefault = () => {
    resetToDefault();
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.searchRow}>
        <View style={styles.field}>
          <Ionicons name="search" size={20} color={COLORS.muted} />
          <TextInput
            testID="location-query"
            value={query}
            onChangeText={setQuery}
            placeholder="Nama tempat atau jalan"
            placeholderTextColor={COLORS.placeholder}
            style={styles.input}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => void runSearch()}
            accessibilityLabel="Nama tempat atau jalan"
          />
        </View>
        <AppButton
          title="Cari"
          onPress={() => void runSearch()}
          disabled={tooShort}
          loading={state.status === 'loading'}
          compact
          testID="location-search-submit"
        />
      </View>

      {state.status === 'idle' && purpose === 'area' ? (
        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          onPress={chooseDefault}
          accessibilityRole="button"
          testID="location-default"
        >
          <Ionicons name="school-outline" size={22} color={COLORS.ink} />
          <View style={styles.rowText}>
            <Text style={styles.name}>{DEFAULT_CENTER.label}</Text>
            <Text style={styles.address}>Titik awal</Text>
          </View>
        </Pressable>
      ) : null}

      {state.status === 'error' ? (
        <Banner tone="error" message={state.message} actionLabel="Coba lagi" onAction={() => void runSearch()} />
      ) : null}

      {state.status === 'done' && state.results.length === 0 ? (
        <Text style={styles.empty}>
          {`Tidak ada tempat yang cocok dengan "${state.query}". Coba nama jalan atau tempat yang lebih umum.`}
        </Text>
      ) : null}

      {state.status === 'done'
        ? state.results.map((place) => (
            <Pressable
              key={place.id}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => choose(place)}
              accessibilityRole="button"
              accessibilityLabel={`${place.name}. ${place.address}`}
              testID={`location-result-${place.id}`}
            >
              <Ionicons name="location-outline" size={22} color={COLORS.ink} />
              <View style={styles.rowText}>
                <Text style={styles.name}>{place.name}</Text>
                <Text style={styles.address} numberOfLines={2}>
                  {place.address}
                </Text>
              </View>
            </Pressable>
          ))
        : null}

      <Text style={styles.attribution}>Pencarian lokasi: Nominatim · © OpenStreetMap contributors</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: SPACING.lg },
  field: {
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
  input: { flex: 1, minWidth: 0, fontSize: 15, fontFamily: FONT.regular, color: COLORS.text, paddingVertical: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 56,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.ink,
  },
  pressed: { opacity: 0.6 },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 16, lineHeight: 22, fontFamily: FONT.semibold, color: COLORS.text },
  address: { fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.muted },
  empty: { fontSize: 14, lineHeight: 20, fontFamily: FONT.regular, color: COLORS.muted, marginBottom: SPACING.md },
  attribution: { marginTop: SPACING.lg, fontSize: 12, lineHeight: 16, fontFamily: FONT.medium, color: COLORS.muted },
});
