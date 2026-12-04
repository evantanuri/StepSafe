import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { LoadingView } from '../components/StateViews';
import DestinationDetailScreen from '../screens/DestinationDetailScreen';
import DestinationsScreen from '../screens/DestinationsScreen';
import InsightScreen from '../screens/InsightScreen';
import LoginScreen from '../screens/LoginScreen';
import MapScreen from '../screens/MapScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ReportDetailScreen from '../screens/ReportDetailScreen';
import ReportFormScreen from '../screens/ReportFormScreen';
import { COLORS } from '../theme/colors';
import type { IconName } from '../utils/labels';
import type { AppStackParamList, AuthStackParamList, MainTabParamList } from './types';

// Struktur mengikuti pola AppNavigator KatalogKu: stack di luar, tab di dalam.
// Stack Auth tampil sebelum login; stack App setelah login.

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, IconName> = {
  Peta: 'map',
  Lapor: 'add-circle',
  Ringkasan: 'stats-chart',
  Tujuan: 'navigate',
  Profil: 'person',
};

const headerStyle = {
  headerStyle: { backgroundColor: COLORS.primary },
  headerTintColor: COLORS.onPrimary,
  headerTitleStyle: { fontWeight: '700' as const },
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerStyle,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarIcon: ({ focused, color, size }) => {
          const name = TAB_ICONS[route.name];
          const icon = (focused ? name : `${name}-outline`) as IconName;
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Peta" component={MapScreen} options={{ title: 'Peta Walkability', tabBarLabel: 'Peta' }} />
      <Tab.Screen name="Lapor" component={ReportFormScreen} options={{ title: 'Laporkan Kondisi', tabBarLabel: 'Lapor' }} />
      <Tab.Screen name="Ringkasan" component={InsightScreen} options={{ title: 'Ringkasan Area', tabBarLabel: 'Ringkasan' }} />
      <Tab.Screen name="Tujuan" component={DestinationsScreen} options={{ title: 'Tujuan Mitra', tabBarLabel: 'Tujuan' }} />
      <Tab.Screen name="Profil" component={ProfileScreen} options={{ title: 'Profil', tabBarLabel: 'Profil' }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { status } = useAuth();

  if (status === 'restoring') return <LoadingView message="Memulihkan sesi..." />;

  if (status === 'signedOut') {
    return (
      <AuthStack.Navigator screenOptions={{ headerShown: false }}>
        <AuthStack.Screen name="Login" component={LoginScreen} />
        <AuthStack.Screen name="Register" component={RegisterScreen} />
      </AuthStack.Navigator>
    );
  }

  return (
    <AppStack.Navigator screenOptions={headerStyle}>
      <AppStack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <AppStack.Screen name="ReportDetail" component={ReportDetailScreen} options={{ title: 'Detail Laporan' }} />
      <AppStack.Screen
        name="DestinationDetail"
        component={DestinationDetailScreen}
        options={{ title: 'Kondisi Sekitar Tujuan' }}
      />
    </AppStack.Navigator>
  );
}
