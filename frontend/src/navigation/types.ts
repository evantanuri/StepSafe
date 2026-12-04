import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { PartnerDestination } from '../services/PartnerService';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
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
  DestinationDetail: {
    destination: PartnerDestination;
    sourceTitle: string;
    groupName: string;
    isDemo: boolean;
  };
};

export type AppNavigation = NativeStackNavigationProp<AppStackParamList>;
