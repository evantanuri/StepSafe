import AuthLayout from '../components/auth/AuthLayout';
import LoginForm from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';

/**
 * Masuk dan Daftar dalam satu layar agar perpindahannya beranimasi seperti
 * Smart Animate Figma (detail animasi di AuthLayout).
 */
export default function AuthScreen() {
  return <AuthLayout renderForm={(tab) => (tab === 'Masuk' ? <LoginForm /> : <RegisterForm />)} />;
}
