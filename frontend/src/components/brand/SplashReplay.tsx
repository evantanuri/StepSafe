import { useEffect } from 'react';
import { Modal } from 'react-native';
import BrandSplash from './BrandSplash';
import { HOP_CYCLE_MS } from './logoGeometry';

/** Lama splash diputar ulang: 2 siklus lompatan logo, sama dengan splash saat aplikasi dibuka. */
export const SPLASH_REPLAY_MS = 2 * HOP_CYCLE_MS;

interface SplashReplayProps {
  visible: boolean;
  onDone: () => void;
}

/** Memutar ulang splash layar penuh, misalnya saat chip merek ditekan. */
export default function SplashReplay({ visible, onDone }: SplashReplayProps) {
  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(onDone, SPLASH_REPLAY_MS);
    return () => clearTimeout(timer);
  }, [visible, onDone]);

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onDone}>
      {visible ? <BrandSplash /> : null}
    </Modal>
  );
}
