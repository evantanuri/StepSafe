import { useEffect, useState } from 'react';

/** true setelah `ms` milidetik sejak komponen pertama kali dipasang. */
export function useMinimumDuration(ms: number): boolean {
  const [elapsed, setElapsed] = useState(ms <= 0);
  useEffect(() => {
    if (ms <= 0) return undefined;
    const timer = setTimeout(() => setElapsed(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return elapsed;
}
