import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { useTranslation } from 'react-i18next';

import { useUnreadCount } from '~/shared/api/queries/people';
import { track } from '~/shared/services/analytics';
import type { IconName } from '~/shared/ui/icons/glyphs';
import { navigatorFade } from '~/shared/ui/motion';
import { TabBar } from '~/widgets/TabBar';

import { MiniPanelSlot } from './sections/MiniPanelSlot';

// Route name in src/app/(tabs) → the `tab` value of the tab events and its label key.
const TABS = [
  { route: 'index', tab: 'today', icon: 'home' },
  { route: 'search', tab: 'search', icon: 'search' },
  { route: 'book', tab: 'book', icon: 'book' },
  { route: 'shopping', tab: 'shopping', icon: 'cart' },
  { route: 'profile', tab: 'profile', icon: 'user' },
] as const satisfies readonly { route: string; tab: string; icon: IconName }[];

// Switching tabs fades the new tab in while the lens slides under it.
const SCREEN_OPTIONS = {
  headerShown: false,
  animation: 'fade',
  transitionSpec: navigatorFade,
} as const;

const tabOf = (route: string | undefined) => TABS.find(item => item.route === route)?.tab;

const NavigationTabBar = ({ state, emitter, navigateToTab }: BottomTabBarProps) => {
  const { t } = useTranslation();
  const activeRoute = state.routes[state.index];
  const activeTab = tabOf(activeRoute?.name);
  const unread = useUnreadCount();
  // «Профіль» carries a dot while a notification is unread (I4).
  const items = TABS.map(({ tab, icon }) => ({
    key: tab,
    icon,
    label: t(`tabs.${tab}`),
    hasBadgeDot: tab === 'profile' && unread > 0,
  }));

  // B · Нижня панель. The `tabPress` event lets the active tab's list scroll to the top.
  const handleTabPress = (tab: string) => {
    const target = TABS.find(item => item.tab === tab);
    const route = state.routes.find(item => item.name === target?.route);
    if (!route || !activeTab) return;

    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (tab === activeTab) {
      track('tab_reselected', { tab });
      return;
    }
    if (event.defaultPrevented) return;
    navigateToTab(route.key);
    track('tab_selected', { tab, from_tab: activeTab });
  };

  return (
    <>
      {/* B1 shows its own «готуєш зараз» card, so F8 stays off the Today tab. */}
      {activeTab !== 'today' && <MiniPanelSlot />}
      <TabBar
        items={items}
        activeKey={activeTab ?? ''}
        onTabPress={handleTabPress}
        testID="tab-bar"
      />
    </>
  );
};

const renderTabBar = (props: BottomTabBarProps) => <NavigationTabBar {...props} />;

// The (tabs) group: five tabs under the glass bar. Screens over the tabs live in the root stack,
// so the bar is not shown on them.
export const TabsLayout = () => (
  <Tabs tabBar={renderTabBar} screenOptions={SCREEN_OPTIONS}>
    {TABS.map(({ route }) => (
      <Tabs.Screen key={route} name={route} />
    ))}
  </Tabs>
);
