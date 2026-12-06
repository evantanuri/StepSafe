import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BORDER, COLORS, RADIUS, SPACING, hardShadow } from '../theme/colors';
import { FONT } from '../theme/typography';
import type { UserProfile } from '../types/api';
import { formatDate } from '../utils/format';
import type { IconName } from '../utils/labels';
import AppButton from './AppButton';
import Card from './Card';
import TextField from './TextField';

// Kartu akun di tab Profil. Ketuk untuk membuka pilihan ubah nama tampilan atau password.
// Backend belum menyediakan endpoint ubah profil (lihat backend/openapi.yaml), jadi form
// tampil tetapi tombol simpan dinonaktifkan sampai endpoint tersedia.

type Editor = 'name' | 'password' | null;

export const PROFILE_EDIT_UNAVAILABLE = 'Segera hadir. Menunggu dukungan server untuk menyimpan perubahan.';

const OPTIONS: { key: Exclude<Editor, null>; label: string; icon: IconName }[] = [
  { key: 'name', label: 'Ubah nama tampilan', icon: 'create-outline' },
  { key: 'password', label: 'Ubah password', icon: 'key-outline' },
];

export default function ProfileAccountCard({ user }: { user: UserProfile }) {
  const [open, setOpen] = useState(false);
  const [editor, setEditor] = useState<Editor>(null);
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const toggle = () => {
    setOpen((prev) => !prev);
    setEditor(null);
  };

  const closeEditor = () => {
    setEditor(null);
    setName(user.name);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <Card>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Akun ${user.name}, ${user.email}`}
        accessibilityHint={open ? 'Tutup pengaturan akun' : 'Buka pengaturan akun'}
        style={styles.profileRow}
        testID="profile-account-toggle"
      >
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
        <View style={[styles.chevron, open && styles.chevronOpen]}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.ink} />
        </View>
      </Pressable>

      {open ? (
        <View style={styles.panel} testID="profile-account-panel">
          {editor === null ? (
            OPTIONS.map((option) => (
              <Pressable
                key={option.key}
                onPress={() => setEditor(option.key)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
                testID={`profile-option-${option.key}`}
              >
                <View style={styles.optionIcon}>
                  <Ionicons name={option.icon} size={18} color={COLORS.ink} />
                </View>
                <Text style={styles.optionLabel}>{option.label}</Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.ink} />
              </Pressable>
            ))
          ) : (
            <View>
              <Text style={styles.editorTitle}>
                {editor === 'name' ? 'Ubah nama tampilan' : 'Ubah password'}
              </Text>
              {editor === 'name' ? (
                <TextField
                  label="Nama tampilan"
                  icon="person-outline"
                  value={name}
                  onChangeText={setName}
                  autoComplete="name"
                  testID="profile-name-input"
                />
              ) : (
                <>
                  <TextField
                    label="Password saat ini"
                    icon="lock-closed-outline"
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    autoComplete="current-password"
                  />
                  <TextField
                    label="Password baru"
                    icon="lock-closed-outline"
                    value={newPassword}
                    onChangeText={setNewPassword}
                    helper="Minimal 6 karakter."
                    secureTextEntry
                    autoComplete="new-password"
                  />
                  <TextField
                    label="Ulangi password baru"
                    icon="lock-closed-outline"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    autoComplete="new-password"
                  />
                </>
              )}
              <View style={styles.notice}>
                <Ionicons name="time-outline" size={18} color={COLORS.ink} />
                <Text style={styles.noticeText}>{PROFILE_EDIT_UNAVAILABLE}</Text>
              </View>
              <View style={styles.actions}>
                <AppButton title="Batal" variant="outline" compact onPress={closeEditor} />
                <AppButton
                  title="Simpan"
                  icon="checkmark"
                  compact
                  disabled
                  onPress={() => undefined}
                  testID="profile-save"
                />
              </View>
            </View>
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minHeight: 56 },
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
  chevron: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.card,
  },
  chevronOpen: { backgroundColor: COLORS.primary },
  panel: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    gap: SPACING.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 52,
    paddingHorizontal: SPACING.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    ...hardShadow(2),
  },
  optionPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
  optionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
  },
  optionLabel: { flex: 1, fontSize: 15, fontFamily: FONT.bold, color: COLORS.text },
  editorTitle: { fontSize: 16, fontFamily: FONT.extrabold, color: COLORS.text, marginBottom: SPACING.sm },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: BORDER,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.warningSoft,
  },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 18, fontFamily: FONT.medium, color: COLORS.ink },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: SPACING.sm },
});
