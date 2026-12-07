import { useEffect, useState } from 'react';

// The one clock of a screen (cooking-engine.mdc): timers store `endsAt`, and the screen derives
// what is left from this `now`. One interval per screen, never one per timer.
export const useNow = (intervalMs = 1000): number => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
};
