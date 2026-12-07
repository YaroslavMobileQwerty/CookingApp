import { renderHook } from '@testing-library/react-native';

import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';

describe('useAuthGate', () => {
  beforeEach(() => {
    useAuthGateStore.setState({ request: null });
  });

  it('runs the action at once for a signed-in person', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
    const run = jest.fn();
    const { result } = await renderHook(() => useAuthGate());

    result.current('comment_post', run);

    expect(run).toHaveBeenCalledTimes(1);
    expect(useAuthGateStore.getState().request).toBeNull();
  });

  it('opens the A4 sheet for a guest and keeps the action for later', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    const run = jest.fn();
    const { result } = await renderHook(() => useAuthGate());

    result.current('comment_post', run);

    expect(run).not.toHaveBeenCalled();
    expect(useAuthGateStore.getState().request).toEqual({ action: 'comment_post', run });
  });
});
