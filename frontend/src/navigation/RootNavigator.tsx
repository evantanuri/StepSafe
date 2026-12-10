import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import BrandSplash from '../components/brand/BrandSplash';
import { HOP_CYCLE_MS } from '../components/brand/logoGeometry';
import { useMinimumDuration } from '../hooks/useMinimumDuration';
import DestinationDetailScreen from '../screens/DestinationDetailScreen';
import LocationSearchScreen from '../screens/LocationSearchScreen';
import DestinationsScreen from '../screens/DestinationsScreen';
import InsightScreen from '../screens/InsightScreen';
import AuthScreen from '../screens/AuthScreen';
import MapScreen from '../screens/MapScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ReportDetailScreen from '../screens/ReportDetailScreen';
import ReportFormScreen from '../screens/ReportFormScreen';
import { BORDER, COLORS } from '../theme/colors';
import BrandTabBar from './BrandTabBar';
import type { AppStackParamList, AuthStackParamList, MainTabParamList } from './types';
import { FONT } from '../theme/typography';

// Struktur mengikuti pola AppNavigator KatalogKu: stack di luar, tab di dalam.
// Stack Auth tampil sebelum login; stack App setelah login.

export const SPLASH_MIN_MS = 2 * HOP_CYCLE_MS;

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Header amber dengan judul tinta, sesuai komponen "AppHeader" di Figma.
const headerStyle = {
  headerStyle: { backgroundColor: COLORS.primary },
  headerTintColor: COLORS.ink,
  headerTitleStyle: { fontFamily: FONT.extrabold, color: COLORS.ink },
  headerShadowVisible: false,
};

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <BrandTabBar {...props} />}
      screenOptions={{
        ...headerStyle,
        // Header tab bisa diberi garis bawah tinta; header native stack tidak mendukungnya.
        headerStyle: { backgroundColor: COLORS.primary, borderBottomWidth: BORDER, borderBottomColor: COLORS.ink },
      }}
    >
      <Tab.Screen name="Peta" component={MapScreen} options={{ title: 'Peta Walkability', tabBarLabel: 'Peta' }} />
      <Tab.Screen name="Ringkasan" component={InsightScreen} options={{ title: 'Ringkasan Area', tabBarLabel: 'Ringkasan' }} />
      <Tab.Screen name="Lapor" component={ReportFormScreen} options={{ title: 'Laporkan Kondisi', tabBarLabel: 'Lapor' }} />
      <Tab.Screen name="Tujuan" component={DestinationsScreen} options={{ title: 'Tujuan Mitra', tabBarLabel: 'Tujuan' }} />
      <Tab.Screen name="Profil" component={ProfileScreen} options={{ title: 'Profil', tabBarLabel: 'Profil' }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { status } = useAuth();
  // Splash tampil minimal 2 siklus animasi (2 x 2,06 detik) saat aplikasi dibuka,
  // agar lompatan 9 balok terlihat utuh meski sesi pulih lebih cepat.
  const splashDone = useMinimumDuration(SPLASH_MIN_MS);

  if (status === 'restoring' || !splashDone) return <BrandSplash message="Memulihkan sesi..." />;

  if (status === 'signedOut') {
    return (
      <AuthStack.Navigator screenOptions={{ headerShown: false }}>
        <AuthStack.Screen name="Auth" component={AuthScreen} />
      </AuthStack.Navigator>
    );
  }

  return (
    <AppStack.Navigator screenOptions={{ ...headerStyle, contentStyle: { backgroundColor: COLORS.background } }}>
      <AppStack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <AppStack.Screen name="ReportDetail" component={ReportDetailScreen} options={{ title: 'Detail Laporan' }} />
      <AppStack.Screen
        name="DestinationDetail"
        component={DestinationDetailScreen}
        options={{ title: 'Detail Tujuan' }}
      />
      <AppStack.Screen name="LocationSearch" component={LocationSearchScreen} options={{ title: 'Cari Lokasi' }} />
    </AppStack.Navigator>
  );
}
