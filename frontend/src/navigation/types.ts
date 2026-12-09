import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Destination } from '../types/integration';

export type AuthStackParamList = {
  /** Masuk dan Daftar dalam satu layar agar perpindahannya beranimasi. */
  Auth: undefined;
};

export type MainTabParamList = {
  Peta: undefined;
  Lapor: undefined;
  Ringkasan: undefined;
  Tujuan: undefined;
  Profil: undefined;
};

export type AppStackParamList = {
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  ReportDetail: { reportId: number; justCreated?: boolean };
  DestinationDetail: { destination: Destination; isDemo: boolean };
  /** area: ubah titik area bersama (tab Peta). report: isi titik laporan di tab Lapor saja. */
  LocationSearch: { purpose: 'area' | 'report' } | undefined;
};

export type AppNavigation = NativeStackNavigationProp<AppStackParamList>;
