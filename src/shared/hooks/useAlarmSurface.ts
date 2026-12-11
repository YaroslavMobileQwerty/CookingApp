import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { type AlarmSurface, useCookingSessionStore } from '~/shared/store/cookingSession';

// F4 · the screens where a ringing timer may sound (decision 11.12.2026): F2 and the home screen.
// While the screen is in focus the alarm plays; when it loses focus the alarm falls silent, unless
// the screen that took focus is one of the two (its own focus came first).
export const useAlarmSurface = (surface: Exclude<AlarmSurface, 'other'>) => {
  useFocusEffect(
    useCallback(() => {
      useCookingSessionStore.getState().setAlarmSurface(surface);
      return () => {
        const store = useCookingSessionStore.getState();
        if (store.alarmSurface === surface) store.setAlarmSurface('other');
      };
    }, [surface]),
  );
};
