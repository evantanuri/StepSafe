import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { AreaProvider, useArea } from '../src/context/AreaContext';
import LocationSearchScreen from '../src/screens/LocationSearchScreen';
import { setPlacePickHandler, takePlacePickHandler } from '../src/services/placePicker';
import {
  buildSearchUrl,
  mapPlaces,
  normalizeQuery,
  resetGeocodingThrottle,
  searchPlaces,
} from '../src/services/GeocodingService';

// Respons asli Nominatim untuk "gedung sate" (9 Des 2026), dipersingkat.
const NOMINATIM_GEDUNG_SATE = [
  {
    place_id: 31703864,
    name: 'Gedung Sate',
    display_name: 'Gedung Sate, 22, Jalan Diponegoro, Citarum, Bandung Wetan, Kota Bandung, Jawa Barat, 40115, Indonesia',
    lat: '-6.9024981',
    lon: '107.6187750',
    type: 'government',
  },
];

const mockGoBack = jest.fn();
let mockRouteParams: { purpose: 'area' | 'report' } | undefined;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
  useRoute: () => ({ key: 'search', name: 'LocationSearch', params: mockRouteParams }),
}));

const originalFetch = global.fetch;
let fetchMock: jest.Mock;

beforeEach(async () => {
  await AsyncStorage.clear();
  resetGeocodingThrottle();
  mockGoBack.mockReset();
  mockRouteParams = undefined;
  fetchMock = jest.fn(async () => ({ ok: true, status: 200, json: async () => NOMINATIM_GEDUNG_SATE }));
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe('GeocodingService (Nominatim)', () => {
  it('memetakan hasil Nominatim, termasuk koordinat berbentuk string', () => {
    expect(mapPlaces(NOMINATIM_GEDUNG_SATE)).toEqual([
      {
        id: '31703864',
        name: 'Gedung Sate',
        address: NOMINATIM_GEDUNG_SATE[0].display_name,
        latitude: -6.9024981,
        longitude: 107.618775,
      },
    ]);
    expect(mapPlaces([{ lat: 'x', lon: '1', display_name: 'Rusak' }])).toEqual([]);
  });

  it('URL membatasi negara Indonesia dan mengutamakan area Bandung', () => {
    const url = new URL(buildSearchUrl('gedung sate', 'https://nominatim.contoh.test'));
    expect(url.pathname).toBe('/search');
    expect(url.searchParams.get('q')).toBe('gedung sate');
    expect(url.searchParams.get('countrycodes')).toBe('id');
    expect(url.searchParams.get('viewbox')).toBeTruthy();
  });

  it('mengirim User-Agent dan Referer yang menyebut aplikasi', async () => {
    await searchPlaces('Gedung Sate');
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers['User-Agent']).toMatch(/^StepSafe\//);
    expect(headers.Referer).toBe('https://stepsafe.stei.fun/');
  });

  it('kata kunci yang sama diambil dari cache tanpa memanggil Nominatim lagi', async () => {
    await searchPlaces('Gedung Sate');
    const again = await searchPlaces('  gedung   SATE ');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(again[0].name).toBe('Gedung Sate');
    expect(normalizeQuery('  gedung   SATE ')).toBe('gedung sate');
  });

  it('kata kunci terlalu pendek tidak dikirim', async () => {
    expect(await searchPlaces('ab')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('menjaga jeda lebih dari 1 detik antarpermintaan', async () => {
    jest.useFakeTimers();
    try {
      await searchPlaces('gedung sate');
      let done = false;
      const second = searchPlaces('alun alun').then(() => {
        done = true;
      });
      await jest.advanceTimersByTimeAsync(500);
      expect(done).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(700);
      await second;
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('HTTP 429 dan jaringan putus menjadi pesan yang jelas', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 429, json: async () => [] });
    await expect(searchPlaces('dago')).rejects.toThrow('Terlalu banyak pencarian');
    resetGeocodingThrottle();
    fetchMock.mockRejectedValueOnce(new Error('Network request failed'));
    await expect(searchPlaces('cisitu')).rejects.toThrow('Pencarian lokasi tidak dapat dijangkau');
  });
});

/** Menampilkan isi konteks area agar test bisa membacanya. */
function AreaProbe() {
  const { sourceLabel } = useArea();
  return <Text testID="area-label">{sourceLabel}</Text>;
}

describe('Layar Cari Lokasi', () => {
  async function renderScreen() {
    await render(
      <AreaProvider>
        <LocationSearchScreen />
        <AreaProbe />
      </AreaProvider>,
    );
  }

  it('mengetik tidak memanggil Nominatim; pencarian hanya saat tombol Cari ditekan', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('location-query'), 'Gedung Sate');
    expect(fetchMock).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('location-search-submit'));
    expect(await screen.findByText('Gedung Sate')).toBeOnTheScreen();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('memilih hasil mengganti titik area lalu kembali ke Peta', async () => {
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('location-query'), 'Gedung Sate');
    await fireEvent.press(screen.getByTestId('location-search-submit'));
    await fireEvent.press(await screen.findByTestId('location-result-31703864'));
    expect(screen.getByTestId('area-label')).toHaveTextContent('Hasil pencarian: Gedung Sate');
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('pilihan cepat titik awal tersedia sebelum mencari', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('location-default'));
    expect(screen.getByTestId('area-label')).toHaveTextContent('Titik awal: Kampus ITB Ganesha');
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('pencarian gagal menampilkan pesan dan tombol coba lagi', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Network request failed'));
    await renderScreen();
    await fireEvent.changeText(screen.getByTestId('location-query'), 'Gedung Sate');
    await fireEvent.press(screen.getByTestId('location-search-submit'));
    expect(await screen.findByText(/tidak dapat dijangkau/)).toBeOnTheScreen();
    expect(screen.getByText('Coba lagi')).toBeOnTheScreen();
  });

  it('mode laporan: tempat terpilih hanya dikirim ke form Lapor, titik area tetap', async () => {
    mockRouteParams = { purpose: 'report' };
    const onPick = jest.fn();
    setPlacePickHandler(onPick);
    await renderScreen();
    expect(screen.queryByTestId('location-default')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('location-query'), 'Gedung Sate');
    await fireEvent.press(screen.getByTestId('location-search-submit'));
    await fireEvent.press(await screen.findByTestId('location-result-31703864'));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: 'Gedung Sate', latitude: -6.9024981 }));
    expect(screen.getByTestId('area-label')).toHaveTextContent('Titik awal: Kampus ITB Ganesha');
    expect(takePlacePickHandler()).toBeNull();
    expect(mockGoBack).toHaveBeenCalled();
  });
});
