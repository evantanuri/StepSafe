import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import Banner from '../components/Banner';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import type { AuthStackParamList } from '../navigation/types';
import { toApiError } from '../services/ApiService';
import { COLORS, SPACING } from '../theme/colors';
import { validateLogin, type LoginValues } from '../utils/validators';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const DEMO_ACCOUNT: LoginValues = { email: 'demo@stepsafe.test', password: 'demo123' };
const INITIAL_VALUES: LoginValues = { email: '', password: '' };

export default function LoginScreen({ navigation }: Props) {
  const { login, notice, clearNotice } = useAuth();
  const { values, errors, handleChange, submit, setValues, setErrors } = useForm(
    INITIAL_VALUES,
    validateLogin,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const onSubmit = submit(async (formValues) => {
    setSubmitting(true);
    setSubmitError(null);
    clearNotice();
    try {
      await login(formValues);
    } catch (caught) {
      setSubmitError(toApiError(caught).message);
      setSubmitting(false);
    }
  });

  const fillDemoAccount = () => {
    setValues(DEMO_ACCOUNT);
    setErrors({});
    setSubmitError(null);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Ionicons name="walk" size={40} color={COLORS.onPrimary} />
            </View>
            <Text style={styles.appName} accessibilityRole="header">
              StepSafe
            </Text>
            <Text style={styles.tagline}>
              Cek kondisi trotoar sebelum berjalan, laporkan hambatan yang kamu temui.
            </Text>
          </View>

          {notice ? <Banner tone="warning" message={notice} /> : null}
          {submitError ? <Banner tone="error" message={submitError} testID="login-error" /> : null}

          <TextField
            label="Email"
            icon="mail-outline"
            value={values.email}
            onChangeText={handleChange('email')}
            error={errors.email}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="nama@contoh.com"
            testID="login-email"
          />
          <TextField
            label="Password"
            icon="lock-closed-outline"
            value={values.password}
            onChangeText={handleChange('password')}
            error={errors.password}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            placeholder="Password"
            testID="login-password"
            onSubmitEditing={onSubmit}
          />

          <AppButton
            title="Masuk"
            icon="log-in-outline"
            onPress={onSubmit}
            loading={submitting}
            testID="login-submit"
          />

          <Pressable
            onPress={fillDemoAccount}
            accessibilityRole="button"
            style={styles.demo}
            testID="login-fill-demo"
          >
            <Text style={styles.demoText}>Isi akun demo (demo@stepsafe.test)</Text>
          </Pressable>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Belum punya akun?</Text>
            <AppButton
              title="Daftar akun baru"
              variant="outline"
              onPress={() => navigation.navigate('Register')}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  content: { padding: SPACING.xl, paddingTop: SPACING.xl * 1.5 },
  brand: { alignItems: 'center', marginBottom: SPACING.xl },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  appName: { fontSize: 30, fontWeight: '800', color: COLORS.primary },
  tagline: { marginTop: 6, fontSize: 15, color: COLORS.muted, textAlign: 'center', lineHeight: 21 },
  demo: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: SPACING.sm },
  demoText: { color: COLORS.primary, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  footer: { marginTop: SPACING.lg, gap: SPACING.sm },
  footerText: { textAlign: 'center', color: COLORS.muted, fontSize: 14 },
});
