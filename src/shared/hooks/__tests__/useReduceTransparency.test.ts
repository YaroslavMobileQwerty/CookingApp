import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { useReduceTransparency } from '~/shared/hooks/useReduceTransparency';

describe('useReduceTransparency', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads the setting and follows its changes', async () => {
    let onChange: ((isEnabled: boolean) => void) | undefined;
    const remove = jest.fn();
    jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(true);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_, handler) => {
      onChange = handler as (isEnabled: boolean) => void;
      return { remove };
    });

    const { result, unmount } = await renderHook(() => useReduceTransparency());
    await waitFor(() => expect(result.current).toBe(true));

    await act(async () => onChange?.(false));
    expect(result.current).toBe(false);

    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
