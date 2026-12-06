import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AuthScreen from '../src/screens/AuthScreen';
import { ApiError } from '../src/services/ApiService';

const mockLogin = jest.fn();
const mockClearNotice = jest.fn();
const mockRegister = jest.fn();

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin, register: mockRegister, notice: null, clearNotice: mockClearNotice }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderLogin() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <AuthScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  mockLogin.mockReset();
  mockRegister.mockReset();
  mockClearNotice.mockReset();
});

describe('AuthScreen', () => {
  it('menampilkan pesan validasi dan tidak memanggil API saat form kosong', async () => {
    await renderLogin();
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(screen.getByText('Email wajib diisi.')).toBeOnTheScreen();
    expect(screen.getByText('Password wajib diisi.')).toBeOnTheScreen();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('mengirim kredensial yang valid ke AuthContext', async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    await renderLogin();

    await fireEvent.changeText(screen.getByTestId('login-email'), 'demo@stepsafe.test');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'demo123');
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(mockLogin).toHaveBeenCalledWith({ email: 'demo@stepsafe.test', password: 'demo123' });
  });

  it('menampilkan pesan Indonesia saat password salah', async () => {
    mockLogin.mockRejectedValueOnce(new ApiError(401, 'INVALID_CREDENTIALS', 'Email atau password salah.'));
    await renderLogin();

    await fireEvent.changeText(screen.getByTestId('login-email'), 'demo@stepsafe.test');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'salah');
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(await screen.findByText('Email atau password salah.')).toBeOnTheScreen();
  });

  it('menampilkan pesan jelas saat server tidak dapat dijangkau', async () => {
    mockLogin.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR'));
    await renderLogin();

    await fireEvent.press(screen.getByTestId('login-fill-demo'));
    await fireEvent.press(screen.getByTestId('login-submit'));

    expect(
      await screen.findByText('Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.'),
    ).toBeOnTheScreen();
  });

  it('tab Daftar menampilkan form daftar di layar yang sama, lalu bisa kembali', async () => {
    await renderLogin();
    expect(screen.getByRole('tab', { name: 'Masuk' })).toBeSelected();

    await fireEvent.press(screen.getByRole('tab', { name: 'Daftar' }));
    expect(screen.getByRole('tab', { name: 'Daftar' })).toBeSelected();
    expect(screen.getByTestId('register-name')).toBeOnTheScreen();
    expect(screen.getByText('Daftar akun StepSafe')).toBeOnTheScreen();
    // Form lama dilepas setelah animasi crossfade selesai.
    await waitFor(() => expect(screen.queryByTestId('login-email', { includeHiddenElements: true })).not.toBeOnTheScreen());

    await fireEvent.press(screen.getByRole('tab', { name: 'Masuk' }));
    expect(screen.getByTestId('login-email')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByTestId('register-name', { includeHiddenElements: true })).not.toBeOnTheScreen());
  });

  it('form daftar tetap memvalidasi konfirmasi password', async () => {
    await renderLogin();
    await fireEvent.press(screen.getByRole('tab', { name: 'Daftar' }));
    await waitFor(() => expect(screen.queryByTestId('login-email', { includeHiddenElements: true })).not.toBeOnTheScreen());
    await fireEvent.changeText(screen.getByTestId('register-name'), 'Pengguna Uji');
    await fireEvent.changeText(screen.getByTestId('register-email'), 'uji@stepsafe.test');
    await fireEvent.changeText(screen.getByTestId('register-password'), 'rahasia1');
    await fireEvent.changeText(screen.getByTestId('register-confirm'), 'rahasia2');
    await fireEvent.press(screen.getByTestId('register-submit'));
    expect(mockRegister).not.toHaveBeenCalled();
  });
});
