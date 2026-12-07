import { fireEvent, render, screen } from '@testing-library/react-native';

import { KitGalleryScreen } from '~/screens/DevScreens/KitGallery';
import i18n from '~/shared/i18n';

let mockAppEnv = 'development';
jest.mock('~/shared/config/environment', () => ({
  getConfig: () => ({ appEnv: mockAppEnv, appVersion: '0.1.0' }),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('expo-router', () => ({
  Redirect: ({ href }: { href: string }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text testID="redirect">{href}</Text>;
  },
}));

describe('KitGalleryScreen', () => {
  afterEach(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows every section and switches the language', async () => {
    await i18n.changeLanguage('uk');
    mockAppEnv = 'development';
    await render(<KitGalleryScreen />);

    for (const name of ['StyledText', 'Actions', 'Forms', 'Display', 'Feedback', 'Icons']) {
      expect(screen.getByRole('header', { name })).toBeTruthy();
    }

    await fireEvent.press(screen.getByRole('radio', { name: 'DE' }));
    expect(i18n.language).toBe('de');
    expect(await screen.findByRole('header', { name: 'UI-Kit' })).toBeTruthy();
  });

  it('is not reachable in a production build', async () => {
    mockAppEnv = 'production';
    await render(<KitGalleryScreen />);

    expect(screen.getByTestId('redirect')).toHaveTextContent('/');
    expect(screen.queryByTestId('screen-dev-kit')).toBeNull();
  });
});
