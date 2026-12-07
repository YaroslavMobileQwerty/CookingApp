import { renderHook, waitFor } from '@testing-library/react-native';
import * as Linking from 'expo-linking';

import { useDeepLinkTracking } from '~/shared/hooks/useDeepLinkTracking';
import { track } from '~/shared/services/analytics';

jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

type UrlListener = (event: { url: string }) => void;

describe('useDeepLinkTracking', () => {
  let listener: UrlListener | undefined;
  const remove = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    listener = undefined;
    jest.spyOn(Linking, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler as UrlListener;
      return { remove } as unknown as ReturnType<typeof Linking.addEventListener>;
    });
  });

  it('J2 · reports the link that started the app and the ones that arrive later', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue('cookingapp://recipe/r1/comments');
    const { unmount } = await renderHook(() => useDeepLinkTracking());

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('deep_link_opened', { kind: 'comments', source: 'link' }),
    );
    listener?.({ url: 'cookingapp://user/u1?invite=tok' });
    expect(track).toHaveBeenCalledWith('deep_link_opened', { kind: 'invite', source: 'link' });

    await unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('stays quiet for a plain start and for links the app does not share', async () => {
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    await renderHook(() => useDeepLinkTracking());

    listener?.({ url: 'cookingapp://expo-development-client/?url=x' });
    expect(track).not.toHaveBeenCalled();
  });
});
