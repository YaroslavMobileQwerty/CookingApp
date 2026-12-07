import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useAccountStart } from '~/shared/hooks/useAccountStart';
import { useAuthStore } from '~/shared/store/auth';

describe('useAccountStart', () => {
  it('starts the account and retries on return to the foreground after a failure', async () => {
    let onChange: ((state: AppStateStatus) => void) | undefined;
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
      onChange = handler as (state: AppStateStatus) => void;
      return { remove } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
    const start = jest.fn().mockResolvedValue(undefined);
    useAuthStore.setState({ status: 'failed', start });

    const { unmount } = await renderHook(() => useAccountStart());
    expect(start).toHaveBeenCalledTimes(1);

    await act(async () => onChange?.('active'));
    expect(start).toHaveBeenCalledTimes(2);

    useAuthStore.setState({ status: 'ready' });
    await act(async () => onChange?.('active'));
    expect(start).toHaveBeenCalledTimes(2);

    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
