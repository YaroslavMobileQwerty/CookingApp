import { act, renderHook } from '@testing-library/react-native';

import { useDebounced } from '~/shared/hooks/useDebounced';

describe('useDebounced', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('settles on the last value once the pause has passed', async () => {
    const { result, rerender } = await renderHook(
      ({ value }: { value: string }) => useDebounced(value, 300),
      {
        initialProps: { value: 'бо' },
      },
    );
    await rerender({ value: 'бор' });
    await act(() => jest.advanceTimersByTime(299));
    expect(result.current).toBe('бо');
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('бор');
  });
});
