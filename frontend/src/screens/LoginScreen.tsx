import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import AppButton from '../components/AppButton';
import AuthLayout from '../components/auth/AuthLayout';
import Banner from '../components/Banner';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { useForm } from '../hooks/useForm';
import type { AuthStackParamList } from '../navigation/types';
import { toApiError } from '../services/ApiService';
import { COLORS, SPACING } from '../theme/colors';
import { validateLogin, type LoginValues } from '../utils/validators';
import { FONT } from '../theme/typography';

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
    <AuthLayout
      active="Masuk"
      onSwitch={() => navigation.navigate('Register')}
      bannerHeight={400}
      headline="Jalan kaki lebih aman, mulai dari trotoar."
      subtitle="Cek kondisi trotoar dan laporkan hambatan di sekitarmu."
    >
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

      <Pressable
        onPress={fillDemoAccount}
        accessibilityRole="button"
        accessibilityHint="Mengisi email demo@stepsafe.test dan passwordnya"
        style={styles.demo}
        hitSlop={8}
        testID="login-fill-demo"
      >
        <Text style={styles.demoText}>Isi akun demo</Text>
      </Pressable>

      <AppButton
        title="Masuk"
        icon="log-in-outline"
        onPress={onSubmit}
        loading={submitting}
        testID="login-submit"
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  demo: { alignSelf: 'flex-end', minHeight: 40, justifyContent: 'center', marginBottom: SPACING.sm },
  demoText: {
    color: COLORS.primaryDeep,
    fontSize: 14,
    fontFamily: FONT.bold,
    textDecorationLine: 'underline',
  },
});
