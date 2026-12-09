import { fireEvent, render, screen } from '@testing-library/react-native';
import { AreaProvider } from '../src/context/AreaContext';
import InsightScreen from '../src/screens/InsightScreen';
import type { SidewalkReport } from '../src/types/api';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

function report(id: number, status: SidewalkReport['status'], category: SidewalkReport['category']): SidewalkReport {
  const now = Date.now();
  return {
    id,
    reporter_id: 1,
    lat: -6.8916,
    lng: 107.6108,
    category,
    severity: 3,
    is_disability_barrier: category === 'no_ramp',
    description: null,
    status,
    confirm_count: 0,
    reject_count: 0,
    resolve_count: 0,
    created_at: new Date(now - 3_600_000).toISOString(),
    expires_at: new Date(now + 6 * 86_400_000).toISOString(),
  };
}

const mockReports = { reports: [report(1, 'verified', 'no_ramp'), report(2, 'resolved', 'broken_surface')] };

jest.mock('../src/services/ApiService', () => ({
  ...jest.requireActual('../src/services/ApiService'),
  ApiService: {
    getWalkability: jest.fn(async () => ({
      lat: -6.8915,
      lng: 107.6107,
      radius_m: 500,
      score: 56,
      label: 'Cukup',
      verified_report_count: 2,
      disability_barrier_count: 1,
    })),
    getInsights: jest.fn(async () => ({
      lat: -6.8915,
      lng: 107.6107,
      radius_m: 500,
      total_verified_reports: 2,
      disability_barrier_ratio: 0.5,
      dominant_issues: [{ category: 'no_ramp', count: 1 }],
      walkability_score: 56,
    })),
    listReports: jest.fn(async () => mockReports),
  },
}));

beforeEach(() => mockNavigate.mockReset());

describe('Tab Ringkasan', () => {
  it('menampilkan penjelasan skor, statistik, isu, dan laporan aktif sekaligus', async () => {
    await render(
      <AreaProvider>
        <InsightScreen />
      </AreaProvider>,
    );
    expect(await screen.findByText('Cukup')).toBeOnTheScreen();
    expect(screen.getByTestId('score-detail')).toBeOnTheScreen();
    expect(screen.getByText('1 hambatan disabilitas (penalti 1,5 kali).')).toBeOnTheScreen();
    expect(screen.getByText('50%')).toBeOnTheScreen();
    expect(screen.getByText('Laporan di area ini (1)')).toBeOnTheScreen();
    expect(screen.getByText('Kampus ITB Ganesha · radius 500 m')).toBeOnTheScreen();
  });

  it('"Semua status" menampilkan juga laporan yang sudah selesai', async () => {
    await render(
      <AreaProvider>
        <InsightScreen />
      </AreaProvider>,
    );
    await screen.findByText('Laporan di area ini (1)');
    await fireEvent.press(screen.getByTestId('insight-status-toggle'));
    expect(screen.getByText('Laporan di area ini (2)')).toBeOnTheScreen();
  });

  it('"Ubah di Peta" membuka tab Peta', async () => {
    await render(
      <AreaProvider>
        <InsightScreen />
      </AreaProvider>,
    );
    await screen.findByText('Cukup');
    await fireEvent.press(screen.getByTestId('insight-change-area'));
    expect(mockNavigate).toHaveBeenCalledWith('Main', { screen: 'Peta' });
  });
});
