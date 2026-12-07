import * as Linking from 'expo-linking';
import { useEffect } from 'react';

import { deepLinkKindOfUrl } from '~/domain/links/deepLink';
import { track } from '~/shared/services/analytics';

// J2 · `deep_link_opened` for every app link, whether it started the app or arrived while it ran.
// The router opens the screen; this only reports which kind of link it was.
const report = (url: string | null) => {
  if (!url) return;
  const kind = deepLinkKindOfUrl(url);
  if (kind) track('deep_link_opened', { kind, source: 'link' });
};

export const useDeepLinkTracking = () => {
  useEffect(() => {
    void Linking.getInitialURL().then(report);
    const subscription = Linking.addEventListener('url', ({ url }) => report(url));
    return () => subscription.remove();
  }, []);
};
