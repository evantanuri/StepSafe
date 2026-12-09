import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** true jika pengguna menyalakan "kurangi gerakan" di pengaturan perangkat. */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => active && setReduceMotion(enabled))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduceMotion;
}
