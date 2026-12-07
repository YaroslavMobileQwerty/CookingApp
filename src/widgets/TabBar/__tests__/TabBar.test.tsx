import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { useReduceTransparency } from '~/shared/hooks/useReduceTransparency';
import { TabBar } from '~/widgets/TabBar';
import type { TabBarItem } from '~/widgets/TabBar/types';

jest.mock('~/shared/hooks/useReduceTransparency', () => ({ useReduceTransparency: jest.fn() }));

const ITEMS: readonly TabBarItem[] = [
  { key: 'today', label: 'Сьогодні', icon: 'home' },
  { key: 'shopping', label: 'Покупки', icon: 'cart', badgeCount: 3 },
  { key: 'profile', label: 'Профіль', icon: 'user', hasBadgeDot: true },
];

describe('TabBar', () => {
  beforeEach(() => {
    jest.mocked(useReduceTransparency).mockReturnValue(false);
  });

  it('marks the active tab and reports presses with the tab key', async () => {
    const onTabPress = jest.fn();
    await render(<TabBar items={ITEMS} activeKey="today" onTabPress={onTabPress} />);

    expect(screen.getByRole('tab', { name: 'Сьогодні', selected: true })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Покупки', selected: false })).toBeTruthy();

    await fireEvent.press(screen.getByRole('tab', { name: 'Покупки' }));
    expect(onTabPress).toHaveBeenCalledWith('shopping');
  });

  it('shows the count badge and the dot badge', async () => {
    await render(<TabBar items={ITEMS} activeKey="today" onTabPress={jest.fn()} />);

    // Decorative: hidden from screen readers, so the queries must include hidden elements.
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('tab-profile-badge', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('tab-today-badge', { includeHiddenElements: true })).toBeNull();
  });

  it('places one lens under the active tab once the bar is laid out', async () => {
    const bar = (
      <TabBar items={ITEMS} activeKey="shopping" onTabPress={jest.fn()} testID="tab-bar" />
    );
    await render(bar);
    expect(screen.queryByTestId('tab-bar-lens')).toBeNull();

    // 3 tabs in 228 pt: padding 4 on each side and gaps of 2 leave 72 pt a tab.
    await fireEvent(screen.getByTestId('tab-bar-row'), 'layout', {
      nativeEvent: { layout: { width: 228, height: 64, x: 0, y: 0 } },
    });

    // The Reanimated mock keeps no shared values, so the slide itself is checked on a device.
    expect(screen.getByTestId('tab-bar-lens')).toHaveStyle({ width: 72 });
  });

  it('is glass on iOS and opaque with Reduce Transparency on', async () => {
    const { rerender } = await render(
      <TabBar items={ITEMS} activeKey="today" onTabPress={jest.fn()} testID="tab-bar" />,
    );
    expect(Platform.OS).toBe('ios');
    expect(screen.getByTestId('tab-bar-glass')).toBeTruthy();

    jest.mocked(useReduceTransparency).mockReturnValue(true);
    await rerender(
      <TabBar items={ITEMS} activeKey="today" onTabPress={jest.fn()} testID="tab-bar" />,
    );
    expect(screen.queryByTestId('tab-bar-glass')).toBeNull();
  });
});
