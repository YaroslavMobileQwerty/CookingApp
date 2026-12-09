import { usePathname, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { trackScreenView } from './index';
import { SCREEN_ROUTES } from './screens';

// Route groups such as `(tabs)` and `(entry)` do not change the URL, and the documented routes
// are written without them (the generator drops them too).
const isGroup = (segment: string) => segment.startsWith('(') && segment.endsWith(')');

// The single navigation listener: every route with a screen code sends `screen_viewed`. The
// pathname is a dependency too, so opening another recipe from a recipe counts as a new view.
// Routes without a code (not found, the development gallery) send nothing.
// `unreachableGroup`: a protected group the user cannot open yet. The router resolves the launch
// URL inside it for a moment before redirecting, and that moment is not a view. `closedRoutes`:
// protected routes outside a group (`friends`, `user/[id]`), for the same reason.
export const useScreenTracking = (
  unreachableGroup?: string,
  closedRoutes?: readonly string[],
): void => {
  const pathname = usePathname();
  const segments: readonly string[] = useSegments();
  const route = `/${segments.filter(segment => !isGroup(segment) && segment !== 'index').join('/')}`;
  const isUnreachable =
    (unreachableGroup !== undefined && segments.includes(unreachableGroup)) ||
    (closedRoutes?.includes(route.slice(1)) ?? false);

  useEffect(() => {
    const screen = SCREEN_ROUTES[route];
    if (screen && !isUnreachable) trackScreenView(screen);
  }, [pathname, route, isUnreachable]);
};
