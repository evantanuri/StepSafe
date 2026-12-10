import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AreaProvider } from '../src/context/AreaContext';
import DestinationDetailScreen from '../src/screens/DestinationDetailScreen';
import DestinationsScreen from '../src/screens/DestinationsScreen';
import { loadDestinations, loadTripPlan } from '../src/services/IntegrationService';
import type { Destination, DestinationList, TripPlan } from '../src/types/integration';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

jest.mock('../src/services/IntegrationService', () => ({
  ...jest.requireActual('../src/services/IntegrationService'),
  loadDestinations: jest.fn(),
  loadTripPlan: jest.fn(),
}));

jest.mock('../src/services/ApiService', () => ({
  ...jest.requireActual('../src/services/ApiService'),
  ApiService: {
    getWalkability: jest.fn(async () => ({
      lat: -6.89,
      lng: 107.61,
      radius_m: 300,
      score: 56,
      label: 'Cukup',
      verified_report_count: 2,
      disability_barrier_count: 1,
    })),
    getInsights: jest.fn(async () => ({
      lat: -6.89,
      lng: 107.61,
      radius_m: 300,
      total_verified_reports: 2,
      disability_barrier_ratio: 0.5,
      dominant_issues: [{ category: 'no_ramp', count: 1 }],
      walkability_score: 56,
    })),
  },
}));

const mockedLoadDestinations = loadDestinations as jest.MockedFunction<typeof loadDestinations>;
const mockedLoadTripPlan = loadTripPlan as jest.MockedFunction<typeof loadTripPlan>;

function place(id: string, name: string, latitude: number, facilities: string[]): Destination {
  return {
    id,
    name,
    category: 'Sunda',
    address: 'Jl. Uji',
    latitude,
    longitude: 107.6107,
    openHours: '10.00-21.00',
    accessibilityFacilities: facilities,
    generalFacilities: ['parkir'],
    description: '',
  };
}

const WITH_RAMP = place('a', 'Warung Ramp', -6.8935, ['ramp']);
const NO_RAMP = place('b', 'Kedai Tanpa Ramp', -6.8955, []);

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderWithProviders(ui: React.ReactElement) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AreaProvider>{ui}</AreaProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  mockNavigate.mockReset();
  mockedLoadDestinations.mockReset();
  mockedLoadTripPlan.mockReset();
});

describe('Tab Tujuan', () => {
  const live: DestinationList = {
    isDemo: false,
    destinations: { view: 'live', data: [WITH_RAMP, NO_RAMP], savedAt: '2026-12-10T03:12:00.000Z' },
  };

  it('mencari dan memfilter di perangkat tanpa memanggil API lagi', async () => {
    mockedLoadDestinations.mockResolvedValue(live);
    await renderWithProviders(<DestinationsScreen />);
    expect(await screen.findByText('Warung Ramp')).toBeOnTheScreen();
    expect(screen.getByText('Kedai Tanpa Ramp')).toBeOnTheScreen();
    expect(screen.queryByTestId('destinations-source')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('destination-search'), 'kedai');
    expect(screen.queryByText('Warung Ramp')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('destination-search'), '');

    await fireEvent.press(screen.getByTestId('destination-filter-button'));
    await fireEvent.press(screen.getByTestId('filter-facility-ramp'));
    await fireEvent.press(screen.getByTestId('filter-apply'));

    await waitFor(() => expect(screen.queryByText('Kedai Tanpa Ramp')).toBeNull());
    expect(screen.getByText('Warung Ramp')).toBeOnTheScreen();
    expect(screen.getByLabelText('Filter, 1 aktif')).toBeOnTheScreen();
    expect(mockedLoadDestinations).toHaveBeenCalledTimes(1);
  });

  it('menutup filter tanpa Terapkan membuang perubahan', async () => {
    mockedLoadDestinations.mockResolvedValue(live);
    await renderWithProviders(<DestinationsScreen />);
    await screen.findByText('Warung Ramp');

    await fireEvent.press(screen.getByTestId('destination-filter-button'));
    await fireEvent.press(screen.getByTestId('filter-facility-ramp'));
    await fireEvent.press(screen.getByTestId('filter-close'));

    await waitFor(() => expect(screen.queryByTestId('filter-sheet')).toBeNull());
    expect(screen.getByText('Kedai Tanpa Ramp')).toBeOnTheScreen();
    expect(screen.getByLabelText('Filter')).toBeOnTheScreen();
  });

  it('CuliNear mati tanpa salinan: pesan jelas dan tombol coba lagi, aplikasi tidak crash', async () => {
    mockedLoadDestinations.mockResolvedValue({
      isDemo: false,
      destinations: { view: 'unavailable', data: null, message: 'CuliNear sedang tidak dapat dijangkau.' },
    });
    await renderWithProviders(<DestinationsScreen />);
    expect(await screen.findByText(/CuliNear sedang tidak dapat dijangkau/)).toBeOnTheScreen();
    expect(screen.getByText('Tidak tersedia')).toBeOnTheScreen();
    expect(screen.getByText('Coba lagi')).toBeOnTheScreen();
  });

  it('data tersimpan ditandai beserta waktunya', async () => {
    mockedLoadDestinations.mockResolvedValue({
      isDemo: false,
      destinations: {
        view: 'stale',
        data: [WITH_RAMP],
        savedAt: '2026-12-10T02:12:00.000Z',
        message: 'Layanan integrasi tidak dapat dijangkau.',
      },
    });
    await renderWithProviders(<DestinationsScreen />);
    expect(await screen.findByText('Tersimpan')).toBeOnTheScreen();
    expect(screen.getByText(/Menampilkan data tersimpan/)).toBeOnTheScreen();
    expect(screen.getByText('Warung Ramp')).toBeOnTheScreen();
  });
});

describe('Detail Tujuan', () => {
  type DetailProps = ComponentProps<typeof DestinationDetailScreen>;
  const props = {
    route: { key: 'detail', name: 'DestinationDetail', params: { destination: WITH_RAMP, isDemo: false } },
    navigation: {},
  } as unknown as DetailProps;

  it('BerangkatPas mati: bagian lain tetap tampil', async () => {
    const plan: TripPlan = {
      isDemo: false,
      departure: { view: 'unavailable', data: null, message: 'BerangkatPas sedang tidak dapat dijangkau.' },
      reviews: { view: 'live', data: [{ id: 'u1', author: 'Penguji', rating: 4, comment: 'Ramp landai.' }] },
    };
    mockedLoadTripPlan.mockResolvedValue(plan);
    await renderWithProviders(<DestinationDetailScreen {...props} />);

    expect(await screen.findByTestId('departure-error')).toBeOnTheScreen();
    expect(screen.getByText('Ramp landai.')).toBeOnTheScreen();
    expect(await screen.findByText('Cukup')).toBeOnTheScreen();
    expect(screen.getByText('Tidak ada ramp')).toBeOnTheScreen();
  });

  it('menampilkan jam berangkat dan menolak jam tiba yang salah format', async () => {
    mockedLoadTripPlan.mockResolvedValue({
      isDemo: false,
      departure: {
        view: 'live',
        data: {
          departAt: '11.32',
          arrivalAt: '12.00',
          totalMinutes: 28,
          routeMinutes: 15,
          weatherMinutes: 3,
          bufferMinutes: 10,
          isApproximation: false,
        },
      },
      reviews: { view: 'live', data: [] },
    });
    await renderWithProviders(<DestinationDetailScreen {...props} />);
    expect(await screen.findByText('11.32')).toBeOnTheScreen();
    expect(screen.getByText('Belum ada ulasan dari pengguna disabilitas untuk tempat ini.')).toBeOnTheScreen();
    expect(mockedLoadTripPlan).toHaveBeenCalledTimes(1);

    await fireEvent.changeText(screen.getByTestId('arrival-time'), '25.00');
    await fireEvent.press(screen.getByTestId('plan-submit'));
    expect(screen.getByText('Gunakan format 24 jam, misalnya 08:30.')).toBeOnTheScreen();
    expect(mockedLoadTripPlan).toHaveBeenCalledTimes(1);

    await fireEvent.changeText(screen.getByTestId('arrival-time'), '18.15');
    await fireEvent.press(screen.getByTestId('travel-mode-car'));
    await fireEvent.press(screen.getByTestId('plan-submit'));
    await waitFor(() => expect(mockedLoadTripPlan).toHaveBeenCalledTimes(2));
    expect(mockedLoadTripPlan.mock.calls[1][0]).toMatchObject({ arrivalTime: '18:15', mode: 'car', tempatId: 'a' });
  });
});
