import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import type { AuthStackParamList } from '../navigation/types';
import { toApiError } from '../services/ApiService';
import { COLORS, SPACING } from '../theme/colors';
import { validateRegister, type RegisterValues } from '../utils/validators';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const INITIAL_VALUES: RegisterValues = { name: '', email: '', password: '', confirmPassword: '' };

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const { values, errors, handleChange, submit } = useForm(INITIAL_VALUES, validateRegister);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const onSubmit = submit(async (formValues) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await register(formValues);
    } catch (caught) {
      setSubmitError(toApiError(caught).message);
      setSubmitting(false);
    }
  });

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title} accessibilityRole="header">
            Daftar akun StepSafe
          </Text>
          <Text style={styles.subtitle}>
            Akun dipakai untuk mengirim laporan dan memvalidasi laporan pengguna lain. Gunakan data
            uji, bukan data pribadi.
          </Text>

          {submitError ? <Banner tone="error" message={submitError} testID="register-error" /> : null}

          <TextField
            label="Nama"
            icon="person-outline"
            value={values.name}
            onChangeText={handleChange('name')}
            error={errors.name}
            autoComplete="name"
            placeholder="Nama tampilan"
            testID="register-name"
          />
          <TextField
            label="Email"
            icon="mail-outline"
            value={values.email}
            onChangeText={handleChange('email')}
            error={errors.email}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            placeholder="nama@contoh.com"
            testID="register-email"
          />
          <TextField
            label="Password"
            icon="lock-closed-outline"
            value={values.password}
            onChangeText={handleChange('password')}
            error={errors.password}
            helper="Minimal 6 karakter."
            secureTextEntry
            autoComplete="new-password"
            testID="register-password"
          />
          <TextField
            label="Ulangi password"
            icon="lock-closed-outline"
            value={values.confirmPassword}
            onChangeText={handleChange('confirmPassword')}
            error={errors.confirmPassword}
            secureTextEntry
            autoComplete="new-password"
            testID="register-confirm"
          />

          <AppButton
            title="Daftar dan masuk"
            icon="person-add-outline"
            onPress={onSubmit}
            loading={submitting}
            testID="register-submit"
          />
          <AppButton
            title="Sudah punya akun? Masuk"
            variant="ghost"
            onPress={() => navigation.goBack()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  content: { padding: SPACING.xl, gap: SPACING.xs },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.primary },
  subtitle: { fontSize: 14, color: COLORS.muted, lineHeight: 20, marginBottom: SPACING.lg },
});
