import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import LoginScreen from '../src/screens/LoginScreen';
import { ApiError } from '../src/services/ApiService';

const mockLogin = jest.fn();
const mockClearNotice = jest.fn();

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ login: mockLogin, notice: null, clearNotice: mockClearNotice }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderLogin() {
  const navigation = { navigate: jest.fn() };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      {/* Hanya navigate yang dipakai layar ini. */}
      <LoginScreen navigation={navigation as never} route={{ key: 'Login', name: 'Login' } as never} />
    </SafeAreaProvider>,
  );
  return navigation;
}

beforeEach(() => {
  mockLogin.mockReset();
  mockClearNotice.mockReset();
});

describe('LoginScreen', () => {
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

  it('tombol daftar membuka layar Register', async () => {
    const navigation = await renderLogin();
    await fireEvent.press(screen.getByRole('button', { name: 'Daftar akun baru' }));
    expect(navigation.navigate).toHaveBeenCalledWith('Register');
  });
});
