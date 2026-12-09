import path from 'path';

import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { COMMUNITY_ROUTES, FEATURES } from '~/shared/config/features';
import { trackScreenView } from '~/shared/services/analytics';
import { SCREEN_ROUTES } from '~/shared/services/analytics/screens';
import { usePreferencesStore } from '~/shared/store/preferences';

// Fonts load natively and the account needs a server; the tree under the root layout is what this test is about.
jest.mock('~/shared/hooks/useAppFonts', () => ({ useAppFonts: () => true }));
jest.mock('~/shared/hooks/useAccountStart', () => ({ useAccountStart: () => {} }));
jest.mock('~/shared/services/analytics', () => ({
  ...jest.requireActual('~/shared/services/analytics'),
  trackScreenView: jest.fn(),
}));
// A1 plays its video natively.
jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({ play: jest.fn(), pause: jest.fn() }),
  VideoView: () => null,
}));

// The real route tree in src/app: every documented route opens the screen with its code.
const APP_DIR = path.resolve(__dirname, '../../../app');

// I5 opens only for a section it knows.
const urlOf = (route: string) =>
  route.replace('[section]', 'general').replace(/\[[^\]]+\]/g, 'test-id');

// The screens of the community: closed while it is off, by a link too.
const isCommunity = (route: string) => COMMUNITY_ROUTES.some(closed => `/${closed}` === route);
const ROUTES = Object.entries(SCREEN_ROUTES);
const OPEN_ROUTES = ROUTES.filter(([route]) => !isCommunity(route));
const CLOSED_ROUTES = ROUTES.filter(([route]) => isCommunity(route));

describe('route tree', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ hasPassedOnboarding: true });
  });

  it('opens A1 at launch until onboarding is passed or skipped', async () => {
    usePreferencesStore.setState({ hasPassedOnboarding: false });

    await renderRouter(APP_DIR, { initialUrl: '/' });

    expect(await screen.findByTestId('screen-A1')).toBeTruthy();
    expect(screen).toHavePathname('/welcome');
    // No tab screen is shown or counted before A1.
    expect(jest.mocked(trackScreenView).mock.calls).toEqual([['A1']]);
  });

  it.each(OPEN_ROUTES)('%s opens %s', async (route, code) => {
    await renderRouter(APP_DIR, { initialUrl: urlOf(route) });

    expect(await screen.findByTestId(`screen-${code}`)).toBeTruthy();
  });

  it.each(CLOSED_ROUTES)('%s does not open %s without the community', async (route, code) => {
    await renderRouter(APP_DIR, { initialUrl: urlOf(route) });

    expect(await screen.findByTestId('screen-B1')).toBeTruthy();
    expect(screen.queryByTestId(`screen-${code}`)).toBeNull();
    expect(trackScreenView).not.toHaveBeenCalledWith(code);
  });

  it.each(CLOSED_ROUTES)('%s opens %s with the community', async (route, code) => {
    const community = jest.replaceProperty(FEATURES, 'community', true);
    try {
      await renderRouter(APP_DIR, { initialUrl: urlOf(route) });

      expect(await screen.findByTestId(`screen-${code}`)).toBeTruthy();
    } finally {
      community.restore();
    }
  });

  it('opens a recipe link over the tabs, so «back» lands on B1', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/recipe/abc' });
    await screen.findByTestId('screen-D1');

    expect(screen).toHavePathname('/recipe/abc');
    expect(router.canGoBack()).toBe(true);

    await act(() => router.back());
    expect(await screen.findByTestId('screen-B1')).toBeTruthy();
    expect(screen).toHavePathname('/');
  });

  it('shows the not-found placeholder for an unknown route', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/no-such-screen' });

    expect(await screen.findByTestId('screen-NotFound')).toBeTruthy();
  });
});
