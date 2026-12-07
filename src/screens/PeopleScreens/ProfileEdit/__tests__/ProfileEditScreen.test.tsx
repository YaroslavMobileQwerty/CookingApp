import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ProfileEditScreen } from '~/screens/PeopleScreens/ProfileEdit';
import { getProfile, updateProfile } from '~/shared/api/people';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useNetworkStore } from '~/shared/store/network';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  getProfile: jest.fn(),
  updateProfile: jest.fn(),
  uploadAvatar: jest.fn(),
  removeAvatarFile: jest.fn(),
  avatarUrl: jest.fn(),
}));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <ProfileEditScreen />
    </QueryClientProvider>,
  );

describe('ProfileEditScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
    useNetworkStore.setState({ isOnline: true });
    jest.mocked(getProfile).mockResolvedValue({
      id: 'u1',
      name: 'Ліна',
      bio: '',
      avatarPath: null,
      relation: 'self',
      friendsCount: 0,
      recipesCount: 0,
    });
    jest.mocked(updateProfile).mockResolvedValue();
  });

  it('I1 · «Зберегти» saves the changed fields and goes back', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByDisplayValue('Ліна')).toBeTruthy());

    await fireEvent.changeText(screen.getByTestId('profile-edit-bio'), 'Супи');
    await fireEvent.press(screen.getByTestId('profile-edit-save'));

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
    expect(updateProfile).toHaveBeenCalledWith({ name: 'Ліна', bio: 'Супи' }, null);
    expect(track).toHaveBeenCalledWith('profile_updated', { changed_fields: ['bio'] });
  });

  it('I1 · «Зберегти» is off without a name (припущення)', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByDisplayValue('Ліна')).toBeTruthy());

    await fireEvent.changeText(screen.getByTestId('profile-edit-name'), '  ');

    expect(screen.getByTestId('profile-edit-save')).toBeDisabled();
  });

  it('J2 · offline, nothing is saved and «Потрібна мережа» shows', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByDisplayValue('Ліна')).toBeTruthy());
    useNetworkStore.setState({ isOnline: false });

    await fireEvent.changeText(screen.getByTestId('profile-edit-name'), 'Ліна К.');
    await fireEvent.press(screen.getByTestId('profile-edit-save'));

    expect(updateProfile).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'profile' });
  });

  it('a failed save keeps the screen and shows a toast', async () => {
    jest.mocked(updateProfile).mockRejectedValue(new Error('boom'));
    const show = jest.spyOn(useToastStore.getState(), 'show');
    await renderScreen();
    await waitFor(() => expect(screen.getByDisplayValue('Ліна')).toBeTruthy());

    await fireEvent.changeText(screen.getByTestId('profile-edit-name'), 'Ліна К.');
    await fireEvent.press(screen.getByTestId('profile-edit-save'));

    await waitFor(() => expect(show).toHaveBeenCalledWith('Не вдалося зберегти. Спробуй ще раз'));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
