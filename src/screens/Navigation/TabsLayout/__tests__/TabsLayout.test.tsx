import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { createSession } from '~/domain/cooking/session';
import { recipe, step } from '~/domain/recipe/__tests__/fixtures';
import { TabsLayout } from '~/screens/Navigation/TabsLayout';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { usePreferencesStore } from '~/shared/store/preferences';
import { ScreenPlaceholder } from '~/widgets/ScreenPlaceholder';

jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));
jest.mock('~/shared/services/notifications', () => ({}));
let mockUnread = 0;
jest.mock('~/shared/api/queries/people', () => ({ useUnreadCount: () => mockUnread }));

const placeholder = (code: string) => {
  const Placeholder = () => <ScreenPlaceholder code={code} />;
  Placeholder.displayName = `Placeholder${code}`;
  return Placeholder;
};

const renderTabs = (initialUrl = '/') =>
  renderRouter(
    {
      '(tabs)/_layout': TabsLayout,
      '(tabs)/index': placeholder('B1'),
      '(tabs)/search': placeholder('C1'),
      '(tabs)/book': placeholder('H1'),
      '(tabs)/shopping': placeholder('G1'),
      '(tabs)/profile': placeholder('I1'),
      'cook/[sessionId]': placeholder('F2'),
    },
    { initialUrl },
  );

describe('TabsLayout', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    usePreferencesStore.setState({ hasPassedOnboarding: true });
    jest.mocked(track).mockClear();
    useCookingSessionStore.setState({ session: null, recipes: {} });
    mockUnread = 0;
  });

  it('I4 · «Профіль» carries a dot while a notification is unread', async () => {
    mockUnread = 2;
    await renderTabs();

    expect(screen.getByTestId('tab-profile-badge', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('tab-today-badge', { includeHiddenElements: true })).toBeNull();
  });

  it('opens the first tab with its tab selected', async () => {
    await renderTabs();

    expect(screen.getByTestId('screen-B1')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Сьогодні', selected: true })).toBeTruthy();
  });

  it('switches tabs and reports where the user came from', async () => {
    await renderTabs();

    await fireEvent.press(screen.getByRole('tab', { name: 'Пошук' }));

    expect(screen).toHavePathname('/search');
    expect(screen.getByRole('tab', { name: 'Пошук', selected: true })).toBeTruthy();
    expect(track).toHaveBeenCalledWith('tab_selected', { tab: 'search', from_tab: 'today' });
  });

  it('reports a press on the active tab as a reselect, without navigating', async () => {
    await renderTabs();

    await fireEvent.press(screen.getByRole('tab', { name: 'Сьогодні' }));

    expect(screen).toHavePathname('/');
    expect(track).toHaveBeenCalledWith('tab_reselected', { tab: 'today' });
    expect(track).not.toHaveBeenCalledWith('tab_selected', expect.anything());
  });
  it('F8 · no mini panel without an active session', async () => {
    await renderTabs();

    expect(screen.queryByTestId('mini-panel')).toBeNull();
  });

  const startOmelette = () => {
    const omelette = recipe('omelette', [step('whisk', { title: 'Збий яйця' })]);
    useCookingSessionStore.setState({
      session: createSession({
        id: 's1',
        recipes: [{ recipeId: 'omelette', servings: 2 }],
        order: ['whisk'],
        stepRecipe: { whisk: 'omelette' },
        now: Date.now(),
      }),
      recipes: { omelette },
    });
  };

  it('F8 · B1 has its own active-cooking card, so the mini panel is not on the Today tab', async () => {
    startOmelette();
    await renderTabs();

    expect(screen.queryByTestId('mini-panel')).toBeNull();
  });

  it('F8 · the mini panel shows the current step and opens F2', async () => {
    startOmelette();
    await renderTabs('/book');

    expect(screen.getByText('Крок 1 з 1 · Збий яйця')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Відкрити готування' }));

    expect(screen).toHavePathname('/cook/s1');
    expect(track).toHaveBeenCalledWith('mini_panel_tapped', { state: 'idle' });
  });
});
