import { DEFAULT_COOKING_SETTINGS } from '~/domain/cooking/settings';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { storage } from '~/shared/services/storage';
import { usePreferencesStore } from '~/shared/store/preferences';

describe('usePreferencesStore', () => {
  beforeEach(() => {
    usePreferencesStore.setState({
      tastes: EMPTY_TASTES,
      hasPassedOnboarding: false,
      notificationsPrimerShownAt: null,
      language: null,
    });
  });

  it('starts with no answers and onboarding not passed', () => {
    const { tastes, hasPassedOnboarding } = usePreferencesStore.getState();

    expect(tastes).toEqual(EMPTY_TASTES);
    expect(tastes.burners).toBe(4);
    expect(hasPassedOnboarding).toBe(false);
  });

  it('keeps answers and the onboarding flag on the device', () => {
    usePreferencesStore.getState().setTastes({ ...EMPTY_TASTES, diet: ['vegan'] });
    usePreferencesStore.getState().markOnboardingPassed();

    expect(JSON.parse(storage.getString('store.preferences') ?? '{}')).toEqual({
      state: {
        cooking: DEFAULT_COOKING_SETTINGS,
        tastes: { ...EMPTY_TASTES, diet: ['vegan'] },
        hasPassedOnboarding: true,
        notificationsPrimerShownAt: null,
        language: null,
      },
      version: 1,
    });
  });

  it('I5 · «Мова» · keeps the language the app last ran in as the chosen one', async () => {
    storage.set(
      'store.preferences',
      JSON.stringify({ state: { hasPassedOnboarding: true, lastLanguage: 'de' }, version: 1 }),
    );

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState().language).toBe('de');
    expect(usePreferencesStore.getState()).not.toHaveProperty('lastLanguage');
  });

  it('starts over when the stored shape is from an unknown version', async () => {
    storage.set(
      'store.preferences',
      JSON.stringify({ state: { level: 'pro', hasPassedOnboarding: true }, version: 0 }),
    );

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState().hasPassedOnboarding).toBe(false);
    expect(usePreferencesStore.getState().tastes).toEqual(EMPTY_TASTES);
  });

  it('gives a setting added later within the same version its default', async () => {
    const { timerNotifications: _added, ...olderCooking } = DEFAULT_COOKING_SETTINGS;
    storage.set(
      'store.preferences',
      JSON.stringify({
        state: { cooking: olderCooking, tastes: EMPTY_TASTES, hasPassedOnboarding: true },
        version: 1,
      }),
    );

    await usePreferencesStore.persist.rehydrate();

    expect(usePreferencesStore.getState().cooking.timerNotifications).toBe(true);
    expect(usePreferencesStore.getState().hasPassedOnboarding).toBe(true);
  });

  it('remembers when A5 was shown, and a new account starts its answers over', () => {
    const { setTastes, markOnboardingPassed, markNotificationsPrimerShown, resetForNewAccount } =
      usePreferencesStore.getState();
    setTastes({ ...EMPTY_TASTES, diet: ['vegan'] });
    markOnboardingPassed();
    markNotificationsPrimerShown(1000);

    expect(usePreferencesStore.getState().notificationsPrimerShownAt).toBe(1000);

    resetForNewAccount();

    expect(usePreferencesStore.getState()).toMatchObject({
      tastes: EMPTY_TASTES,
      hasPassedOnboarding: true,
      notificationsPrimerShownAt: null,
    });
  });
});
