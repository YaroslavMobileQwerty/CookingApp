import { useEffect } from 'react';

import { setAnalyticsContext, track } from '~/shared/services/analytics';
import { getIsOnline, subscribeNetwork } from '~/shared/services/network';
import { useNetworkStore } from '~/shared/store/network';

// J2 · «Мережа зникла» / «Мережа з'явилась». Mounted once in the root layout.
export const useNetworkWatch = () => {
  useEffect(() => {
    const apply = (isOnline: boolean) => {
      // Every event carries `is_online`, so the context changes before anything is reported.
      setAnalyticsContext({ isOnline });
      const { isOnline: wasOnline, offlineSince, setOnline } = useNetworkStore.getState();
      if (isOnline === wasOnline) return;
      const now = Date.now();
      if (isOnline) {
        const offlineSec = offlineSince === null ? 0 : Math.round((now - offlineSince) / 1000);
        // The sync queue arrives in package 2.2; until then nothing waits to be sent.
        track('offline_exited', { offline_sec: offlineSec, queued_actions: 0 });
      } else {
        track('offline_entered');
      }
      setOnline(isOnline, now);
    };
    apply(getIsOnline());
    return subscribeNetwork(apply);
  }, []);
};
