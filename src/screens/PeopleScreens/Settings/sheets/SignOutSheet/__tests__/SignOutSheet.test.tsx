import { fireEvent, render, screen } from '@testing-library/react-native';

import { SignOutSheet } from '~/screens/PeopleScreens/Settings/sheets/SignOutSheet';
import i18n from '~/shared/i18n';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

describe('SignOutSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('asks before signing out: «Вийти» confirms, «Скасувати» does nothing', async () => {
    const onConfirm = jest.fn();
    const onDismiss = jest.fn();
    await render(
      <SignOutSheet isOpen isBusy={false} onConfirm={onConfirm} onDismiss={onDismiss} />,
    );

    expect(screen.getByText('Вийти з акаунта?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('sign-out-cancel'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('sign-out-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
