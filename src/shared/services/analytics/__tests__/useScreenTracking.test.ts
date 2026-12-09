import { renderHook } from '@testing-library/react-native';
import { usePathname, useSegments } from 'expo-router';

import { trackScreenView } from '~/shared/services/analytics';
import { useScreenTracking } from '~/shared/services/analytics/useScreenTracking';

jest.mock('expo-router', () => ({ usePathname: jest.fn(), useSegments: jest.fn() }));
jest.mock('~/shared/services/analytics', () => ({ trackScreenView: jest.fn() }));

const navigateTo = (pathname: string, segments: string[]) => {
  jest.mocked(usePathname).mockReturnValue(pathname);
  jest.mocked(useSegments).mockReturnValue(segments as ReturnType<typeof useSegments>);
};

describe('useScreenTracking', () => {
  beforeEach(() => {
    jest.mocked(trackScreenView).mockClear();
  });

  it('does not count a route in a group the user cannot open yet', async () => {
    navigateTo('/', ['(tabs)']);
    const { rerender } = await renderHook(() => useScreenTracking('(tabs)'));
    navigateTo('/welcome', ['(entry)', 'welcome']);
    await rerender({});

    expect(jest.mocked(trackScreenView).mock.calls).toEqual([['A1']]);
  });

  it('does not count a closed route on the way to where the router sends the user', async () => {
    navigateTo('/friends', ['friends']);
    const { rerender } = await renderHook(() => useScreenTracking(undefined, ['friends']));
    navigateTo('/', ['(tabs)']);
    await rerender({});

    expect(jest.mocked(trackScreenView).mock.calls).toEqual([['B1']]);
  });

  it('sends the screen code of the route', async () => {
    navigateTo('/welcome', ['welcome']);
    await renderHook(() => useScreenTracking());

    expect(trackScreenView).toHaveBeenCalledWith('A1');
  });

  it('ignores route groups, as the documented routes do', async () => {
    navigateTo('/welcome', ['(entry)', 'welcome']);
    const { rerender } = await renderHook(() => useScreenTracking());
    navigateTo('/', ['(tabs)']);
    await rerender({});
    navigateTo('/search', ['(tabs)', 'search']);
    await rerender({});

    expect(jest.mocked(trackScreenView).mock.calls).toEqual([['A1'], ['B1'], ['C1']]);
  });

  it('counts another recipe on the same route as a new view', async () => {
    navigateTo('/recipe/1', ['recipe', '[id]']);
    const { rerender } = await renderHook(() => useScreenTracking());
    navigateTo('/recipe/2', ['recipe', '[id]']);
    await rerender({});

    expect(trackScreenView).toHaveBeenCalledTimes(2);
    expect(trackScreenView).toHaveBeenLastCalledWith('D1');
  });

  it('sends nothing for a route without a screen code', async () => {
    navigateTo('/dev/kit', ['dev', 'kit']);
    await renderHook(() => useScreenTracking());

    expect(trackScreenView).not.toHaveBeenCalled();
  });
});
