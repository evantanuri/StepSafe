import Constants from 'expo-constants';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import Card from '../components/Card';
import InfoRow from '../components/InfoRow';
import { API_BASE_URL } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { ApiService, toApiError } from '../services/ApiService';
import { isSimulatedPartnerOutage, setSimulatedPartnerOutage } from '../services/PartnerService';
import { BORDER, COLORS, SPACING, hardShadow } from '../theme/colors';
import { formatDate, formatDateTime } from '../utils/format';
import { FONT } from '../theme/typography';

type HealthState = { tone: 'success' | 'error'; message: string } | null;

export default function ProfileScreen() {
  const { user, profileError, refreshProfile, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [health, setHealth] = useState<HealthState>(null);
  const [checking, setChecking] = useState(false);
  const [outage, setOutage] = useState(isSimulatedPartnerOutage());

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  };

  const checkServer = async () => {
    setChecking(true);
    try {
      const result = await ApiService.health();
      setHealth({
        tone: 'success',
        message: `Server aktif, database ${result.database === 'connected' ? 'terhubung' : result.database}. Dicek ${formatDateTime(result.timestamp)}.`,
      });
    } catch (caught) {
      setHealth({ tone: 'error', message: toApiError(caught).message });
    } finally {
      setChecking(false);
    }
  };

  const toggleOutage = (next: boolean) => {
    setSimulatedPartnerOutage(next);
    setOutage(next);
  };

  const confirmLogout = () => {
    Alert.alert('Keluar dari StepSafe?', 'Draf laporan yang belum terkirim tetap tersimpan di perangkat.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {profileError ? (
        <Banner
          tone="warning"
          message={`Profil belum dapat dimuat. ${profileError.message}`}
          actionLabel="Coba lagi"
          onAction={() => void onRefresh()}
        />
      ) : null}

      {user ? (
        <Card>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.name.trim().charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.profileText}>
              <Text style={styles.name} accessibilityRole="header">
                {user.name}
              </Text>
              <Text style={styles.email}>{user.email}</Text>
              <Text style={styles.email}>Bergabung {formatDate(user.created_at)}</Text>
            </View>
          </View>
        </Card>
      ) : null}

      {user ? (
        <Card title="Skor reputasi" subtitle="Menunjukkan kredibilitas kontribusimu.">
          <Text style={styles.reputation} accessibilityLabel={`Skor reputasi ${user.reputation_score}`}>
            {user.reputation_score}
          </Text>
          <Text style={styles.rule}>+10 saat laporanmu terverifikasi komunitas.</Text>
          <Text style={styles.rule}>+2 saat konfirmasimu melengkapi verifikasi atau penyelesaian.</Text>
          <Text style={styles.rule}>-5 saat laporanmu ditolak komunitas.</Text>
        </Card>
      ) : null}

      <Card title="Koneksi server" subtitle={API_BASE_URL}>
        {health ? <Banner tone={health.tone} message={health.message} /> : null}
        <AppButton
          title="Cek koneksi"
          icon="pulse-outline"
          variant="outline"
          onPress={() => void checkServer()}
          loading={checking}
        />
      </Card>

      <Card title="Alat uji" subtitle="Untuk demo ketahanan aplikasi.">
        <Pressable
          style={styles.switchRow}
          onPress={() => toggleOutage(!outage)}
          accessibilityRole="switch"
          accessibilityState={{ checked: outage }}
          accessibilityLabel="Simulasikan API mitra mati"
        >
          <View style={styles.switchText}>
            <Text style={styles.switchLabel}>Simulasikan API mitra mati</Text>
            <Text style={styles.rule}>
              Tab Tujuan akan memakai data tersimpan atau menampilkan pesan gagal tanpa crash.
            </Text>
          </View>
          <Switch
            value={outage}
            onValueChange={toggleOutage}
            trackColor={{ true: COLORS.primary, false: COLORS.divider }}
            thumbColor={outage ? COLORS.ink : COLORS.card}
          />
        </Pressable>
      </Card>

      <Card title="Tentang aplikasi">
        <InfoRow label="Versi" value={Constants.expoConfig?.version ?? '-'} />
        <InfoRow label="Kelompok" value="StepSafe (K01)" />
        <InfoRow label="Mata kuliah" value="II3140 PWAM · II3160 TST" />
      </Card>

      <AppButton title="Keluar" icon="log-out-outline" variant="danger" onPress={confirmLogout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xl * 2 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    ...hardShadow(2),
  },
  avatarText: { fontSize: 24, fontFamily: FONT.extrabold, color: COLORS.onPrimary },
  profileText: { flex: 1 },
  name: { fontSize: 18, fontFamily: FONT.extrabold, color: COLORS.text },
  email: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.muted },
  reputation: { fontSize: 40, fontFamily: FONT.extrabold, color: COLORS.ink, marginBottom: SPACING.sm },
  rule: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.muted, lineHeight: 19 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 56 },
  switchText: { flex: 1 },
  switchLabel: { fontSize: 15, fontFamily: FONT.semibold, color: COLORS.text },
});
