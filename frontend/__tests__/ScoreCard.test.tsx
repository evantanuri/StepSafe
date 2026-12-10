import { fireEvent, render, screen } from '@testing-library/react-native';
import ScoreCard from '../src/components/ScoreCard';
import type { EnvironmentalConditions } from '../src/types/api';

const FALLBACK_ENV: EnvironmentalConditions = {
  temperature_c: null,
  rain_mm: null,
  european_aqi: null,
  pm2_5: null,
  source: 'open-meteo',
  is_fallback: true,
};

describe('ScoreCard', () => {
  it('tidak menampilkan skor 100 sebagai kondisi baik saat belum ada laporan terverifikasi', async () => {
    await render(<ScoreCard score={100} label="Sangat Layak" verifiedReportCount={0} radius={500} />);

    expect(screen.getByText('Data belum cukup')).toBeOnTheScreen();
    expect(screen.queryByText('100')).toBeNull();
    expect(screen.queryByText('Sangat Layak')).toBeNull();
  });

  it('menampilkan skor, label, dan jumlah hambatan disabilitas', async () => {
    await render(
      <ScoreCard
        score={56}
        label="Cukup"
        verifiedReportCount={2}
        disabilityBarrierCount={1}
        radius={500}
      />,
    );

    expect(screen.getByText('56')).toBeOnTheScreen();
    expect(screen.getByText('Cukup')).toBeOnTheScreen();
    expect(screen.getByText('Radius 500 m')).toBeOnTheScreen();
    // Penjelasan tersembunyi sampai tombol panah ditekan.
    expect(screen.queryByText('1 hambatan disabilitas (penalti 1,5 kali).')).toBeNull();
    await fireEvent.press(screen.getByTestId('score-detail-toggle'));
    expect(screen.getByText('1 hambatan disabilitas (penalti 1,5 kali).')).toBeOnTheScreen();
  });

  it('tetap tampil saat data cuaca gagal dimuat', async () => {
    await render(
      <ScoreCard score={56} label="Cukup" verifiedReportCount={2} radius={500} environment={FALLBACK_ENV} />,
    );

    expect(screen.getByText('56')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Data cuaca dan kualitas udara tidak tersedia saat ini. Kondisi trotoar tetap dapat dibaca.',
      ),
    ).toBeOnTheScreen();
  });

  it('di tab Peta, tombol panah membuka Ringkasan tanpa membuka penjelasan di kartu', async () => {
    const onOpenDetail = jest.fn();
    await render(
      <ScoreCard score={56} label="Cukup" verifiedReportCount={2} radius={500} detail="link" onOpenDetail={onOpenDetail} />,
    );
    expect(screen.queryByTestId('score-detail-toggle')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Buka ringkasan area'));
    expect(onOpenDetail).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('score-detail')).toBeNull();
  });

  it('di tab Ringkasan, penjelasan skor langsung tampil', async () => {
    await render(
      <ScoreCard score={56} label="Cukup" verifiedReportCount={2} disabilityBarrierCount={1} radius={500} detail="inline" />,
    );
    expect(screen.getByTestId('score-detail')).toBeOnTheScreen();
    expect(screen.getByText('1 hambatan disabilitas (penalti 1,5 kali).')).toBeOnTheScreen();
    expect(screen.queryByTestId('score-detail-toggle')).toBeNull();
  });
});
