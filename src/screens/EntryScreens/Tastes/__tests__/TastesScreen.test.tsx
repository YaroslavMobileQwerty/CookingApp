import { fireEvent, render, screen } from '@testing-library/react-native';

import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { TastesScreen } from '~/screens/EntryScreens/Tastes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { usePreferencesStore } from '~/shared/store/preferences';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() };
const mockSetOptions = jest.fn();
let mockParams: { mode?: string } = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ setOptions: mockSetOptions }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(effect, [effect]);
  },
}));
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'uk', measurementSystem: 'metric' }],
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const next = () => fireEvent.press(screen.getByTestId('tastes-next'));
const skip = () => fireEvent.press(screen.getByTestId('tastes-skip'));

describe('TastesScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    usePreferencesStore.setState({ tastes: EMPTY_TASTES });
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
  });

  it('A3 · a diet chip toggles and is kept on the device at once', async () => {
    await render(<TastesScreen />);

    await fireEvent.press(screen.getByRole('checkbox', { name: 'веганське' }));

    expect(usePreferencesStore.getState().tastes.diet).toEqual(['vegan']);
    expect(track).toHaveBeenCalledWith('tastes_option_toggled', {
      question: 'diet',
      option: 'vegan',
      selected: true,
    });
  });

  it('A3 · «немає обмежень» is on by default, turns off with a diet and clears it', async () => {
    await render(<TastesScreen />);
    const none = () => screen.getByRole('checkbox', { name: 'немає обмежень' });

    expect(none().props.accessibilityState).toMatchObject({ checked: true });

    await fireEvent.press(screen.getByRole('checkbox', { name: 'веганське' }));
    expect(none().props.accessibilityState).toMatchObject({ checked: false });

    await fireEvent.press(none());
    expect(usePreferencesStore.getState().tastes.diet).toEqual([]);
    expect(none().props.accessibilityState).toMatchObject({ checked: true });
    expect(track).toHaveBeenCalledWith('tastes_option_toggled', {
      question: 'diet',
      option: 'none',
      selected: true,
    });
  });

  it('A3 · «Далі» answers the question; cuisines, «не їм» and allergens share a page', async () => {
    await render(<TastesScreen />);

    await next();

    expect(track).toHaveBeenCalledWith('tastes_question_answered', {
      question: 'diet',
      selected_count: 0,
    });
    expect(screen.getByText('Що любиш їсти?')).toBeTruthy();
    expect(screen.getByText('Не їм')).toBeTruthy();
    expect(screen.getByText('Алергії й непереносимість')).toBeTruthy();
    expect(screen.getByLabelText('Питання 2 з 4')).toBeTruthy();
  });

  it('A3 · «Додати своє» adds a typed product without sending its text', async () => {
    await render(<TastesScreen />);
    await next();

    await fireEvent.press(screen.getByRole('button', { name: 'Додати своє' }));
    await fireEvent.changeText(screen.getByTestId('tastes-add-own-input'), 'кріп');
    await fireEvent(screen.getByTestId('tastes-add-own-input'), 'submitEditing');

    expect(usePreferencesStore.getState().tastes.avoidedCustom).toEqual(['кріп']);
    expect(track).toHaveBeenCalledWith('tastes_option_toggled', {
      question: 'cuisines',
      option: 'custom',
      selected: true,
    });
    expect(screen.getByRole('checkbox', { name: 'кріп' })).toBeTruthy();
  });

  it('A3 · burners stay between 1 and 6, starting at 4', async () => {
    await render(<TastesScreen />);
    await skip();
    await skip();

    for (let tap = 0; tap < 3; tap += 1) {
      await fireEvent.press(screen.getByTestId('tastes-burners-increase'));
    }

    expect(usePreferencesStore.getState().tastes.burners).toBe(6);
    expect(screen.getByTestId('tastes-burners-increase').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(track).toHaveBeenCalledWith('tastes_question_skipped', { question: 'cuisines' });
  });

  it('A3 · an appliance toggle switches it on', async () => {
    await render(<TastesScreen />);
    await skip();
    await skip();

    await fireEvent.press(screen.getByTestId('toggle-oven'));

    expect(usePreferencesStore.getState().tastes.equipment).toEqual(['oven']);
  });

  it('A3 · units follow the device region until picked; the last «Далі» opens A4', async () => {
    await render(<TastesScreen />);
    await next();
    await skip();
    await next();

    expect(
      screen.getByRole('radio', { name: 'Метричні, г, кг, мл, л, °C' }).props.accessibilityState,
    ).toMatchObject({ checked: true });

    await next();

    expect(usePreferencesStore.getState().tastes.units).toBe('metric');
    expect(track).toHaveBeenCalledWith('tastes_completed', { answered_count: 3, skipped_count: 1 });
    expect(mockRouter.push).toHaveBeenCalledWith('/sign-in');
  });

  it('A3 · a linked account goes straight to B1', async () => {
    useAuthStore.setState({ user: { id: 'u1', isAnonymous: false } });
    await render(<TastesScreen />);

    for (let page = 0; page < 4; page += 1) await skip();

    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/');
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('A3 · back goes to the previous question, and from the first to A2', async () => {
    await render(<TastesScreen />);
    await next();

    await fireEvent.press(screen.getByTestId('tastes-back'));
    expect(screen.getByText('Є обмеження в їжі?')).toBeTruthy();
    expect(mockRouter.back).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('tastes-back'));
    expect(mockRouter.back).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'A3', method: 'button' });
  });

  describe('edit mode from I1', () => {
    beforeEach(() => {
      mockParams = { mode: 'edit' };
      usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, units: 'metric' } });
    });

    it('A3 · has no «Пропустити» and keeps changes as a draft until «Зберегти»', async () => {
      await render(<TastesScreen />);

      expect(screen.queryByTestId('tastes-skip')).toBeNull();
      await fireEvent.press(screen.getByRole('checkbox', { name: 'веганське' }));
      expect(usePreferencesStore.getState().tastes.diet).toEqual([]);

      await next();
      await next();
      // «Обладнання» is the last page: the units are edited in I5.
      expect(screen.getByTestId('tastes-equipment')).toBeTruthy();
      expect(screen.queryByTestId('tastes-next')).toBeNull();
      await fireEvent.press(screen.getByTestId('tastes-save'));

      expect(screen.queryByTestId('tastes-units')).toBeNull();
      expect(usePreferencesStore.getState().tastes.units).toBe('metric');

      expect(usePreferencesStore.getState().tastes.diet).toEqual(['vegan']);
      expect(track).toHaveBeenCalledWith('tastes_updated', { changed_questions: ['diet'] });
      expect(track).not.toHaveBeenCalledWith('tastes_question_answered', expect.anything());
      expect(mockRouter.dismissTo).toHaveBeenCalledWith({
        pathname: '/profile',
        params: { saved: expect.any(String) },
      });
    });

    it('A3 · back from the first question returns to I5 without saving', async () => {
      await render(<TastesScreen />);
      await fireEvent.press(screen.getByRole('checkbox', { name: 'веганське' }));

      await fireEvent.press(screen.getByTestId('tastes-back'));

      expect(mockRouter.dismissTo).toHaveBeenCalledWith('/profile');
      expect(usePreferencesStore.getState().tastes.diet).toEqual([]);
    });
  });
});
