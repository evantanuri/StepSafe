import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HOP_CYCLE_MS } from '../src/components/brand/logoGeometry';
import AuthScreen from '../src/screens/AuthScreen';

jest.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ login: jest.fn(), register: jest.fn(), notice: null, clearNotice: jest.fn() }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe('chip StepSafe di layar Masuk', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('memutar ulang splash selama 2 siklus animasi logo', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <AuthScreen />
      </SafeAreaProvider>,
    );
    expect(screen.queryByTestId('brand-splash')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('auth-brand-chip'));
    expect(screen.getByTestId('brand-splash')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(2 * HOP_CYCLE_MS - 1));
    expect(screen.getByTestId('brand-splash')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByTestId('brand-splash')).not.toBeOnTheScreen();
  });
});
