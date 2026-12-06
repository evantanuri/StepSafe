import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  ApiService,
  setAuthToken,
  setUnauthorizedHandler,
  toApiError,
} from '../services/ApiService';
import type { LoginInput, RegisterInput, UserProfile } from '../types/api';

// Menyimpan JWT di SecureStore (Keystore Android), memulihkan sesi saat
// aplikasi dibuka, dan keluar otomatis saat token ditolak server (401).

const TOKEN_KEY = 'stepsafe.jwt';

export type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: AuthStatus;
  user: UserProfile | null;
  /** Gagal memuat profil karena jaringan; sesi tetap dianggap aktif. */
  profileError: ApiError | null;
  /** Pesan sekali tampil di layar login, misalnya sesi berakhir. */
  notice: string | null;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function saveToken(token: string | null): Promise<void> {
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Jika penyimpanan aman gagal, sesi tetap berjalan selama aplikasi terbuka.
  }
}

async function readToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const endSession = useCallback(async (message: string | null) => {
    setAuthToken(null);
    await saveToken(null);
    setUser(null);
    setProfileError(null);
    setNotice(message);
    setStatus('signedOut');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void endSession(
        'Sesi kamu berakhir. Silakan masuk lagi. Draf laporan yang belum terkirim tetap tersimpan.',
      );
    });
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      const token = await readToken();
      if (!active) return;
      if (!token) {
        setStatus('signedOut');
        return;
      }
      setAuthToken(token);
      try {
        const profile = await ApiService.getProfile();
        if (!active) return;
        setUser(profile);
        setStatus('signedIn');
      } catch (caught) {
        if (!active) return;
        const error = toApiError(caught);
        if (error.status === 401 || error.code === 'USER_NOT_FOUND') {
          await endSession('Sesi kamu berakhir. Silakan masuk lagi.');
          return;
        }
        // Server tidak terjangkau: tetap masuk agar data cache dan draf bisa dipakai.
        setProfileError(error);
        setStatus('signedIn');
      }
    })();
    return () => {
      active = false;
    };
  }, [endSession]);

  const startSession = useCallback(async (token: string, profile: UserProfile) => {
    setAuthToken(token);
    await saveToken(token);
    setUser(profile);
    setProfileError(null);
    setNotice(null);
    setStatus('signedIn');
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const result = await ApiService.login({
        email: input.email.trim().toLowerCase(),
        password: input.password,
      });
      await startSession(result.token, result.user);
    },
    [startSession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const result = await ApiService.register({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        password: input.password,
      });
      await startSession(result.token, result.user);
    },
    [startSession],
  );

  const logout = useCallback(() => endSession(null), [endSession]);

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await ApiService.getProfile();
      setUser(profile);
      setProfileError(null);
    } catch (caught) {
      setProfileError(toApiError(caught));
    }
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      profileError,
      notice,
      login,
      register,
      logout,
      refreshProfile,
      clearNotice,
    }),
    [status, user, profileError, notice, login, register, logout, refreshProfile, clearNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return context;
}
