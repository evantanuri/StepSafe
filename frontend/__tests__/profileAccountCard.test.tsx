import { fireEvent, render, screen } from '@testing-library/react-native';
import ProfileAccountCard, { PROFILE_EDIT_UNAVAILABLE } from '../src/components/ProfileAccountCard';
import type { UserProfile } from '../src/types/api';

const user = {
  id: 1,
  name: 'Pengguna Demo',
  email: 'demo@stepsafe.test',
  reputation_score: 10,
  created_at: '2026-12-01T00:00:00.000Z',
} as UserProfile;

describe('ProfileAccountCard', () => {
  it('tertutup di awal, lalu membuka pilihan ubah nama dan password', async () => {
    await render(<ProfileAccountCard user={user} />);
    expect(screen.queryByTestId('profile-account-panel')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('profile-account-toggle'));
    expect(screen.getByText('Ubah nama tampilan')).toBeOnTheScreen();
    expect(screen.getByText('Ubah password')).toBeOnTheScreen();
  });

  it('form ubah nama terisi nama saat ini dan tombol simpan nonaktif', async () => {
    await render(<ProfileAccountCard user={user} />);
    await fireEvent.press(screen.getByTestId('profile-account-toggle'));
    await fireEvent.press(screen.getByTestId('profile-option-name'));

    expect(screen.getByTestId('profile-name-input').props.value).toBe('Pengguna Demo');
    expect(screen.getByText(PROFILE_EDIT_UNAVAILABLE)).toBeOnTheScreen();
    expect(screen.getByTestId('profile-save')).toBeDisabled();
  });

  it('Batal kembali ke daftar pilihan', async () => {
    await render(<ProfileAccountCard user={user} />);
    await fireEvent.press(screen.getByTestId('profile-account-toggle'));
    await fireEvent.press(screen.getByTestId('profile-option-password'));
    expect(screen.getByLabelText('Password baru')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Batal' }));
    expect(screen.getByTestId('profile-option-password')).toBeOnTheScreen();
  });
});
