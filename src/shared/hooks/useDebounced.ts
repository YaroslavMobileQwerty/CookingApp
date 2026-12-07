import { useEffect, useState } from 'react';

// C1 · suggestions wait 300 ms after the last key, C2 recounts 400 ms after the last change.
export const useDebounced = <T>(value: T, delayMs: number): T => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
};
