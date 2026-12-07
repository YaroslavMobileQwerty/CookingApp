import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { NotificationsPrimerSheet } from '~/widgets/NotificationsPrimerSheet';

import type { NotificationsPrimerSheetProps } from '~/widgets/NotificationsPrimerSheet/types';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const renderSheet = (props: Partial<NotificationsPrimerSheetProps> = {}) => {
  const handlers = {
    onEnable: jest.fn(),
    onOpenSettings: jest.fn(),
    onNotNow: jest.fn(),
    onDismiss: jest.fn(),
  };
  const result = render(
    <NotificationsPrimerSheet
      isOpen
      isBlocked={false}
      dateText="субота, 6 грудня"
      timeText="18:42"
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, result };
};

describe('NotificationsPrimerSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('A5 · shows the sample notification with the given date and time', async () => {
    const { result } = renderSheet();
    await result;

    expect(screen.getByText('Скажемо, коли макарони готові')).toBeTruthy();
    expect(screen.getByText('18:42')).toBeTruthy();
    expect(screen.getByText('субота, 6 грудня')).toBeTruthy();
    expect(screen.getByTestId('notifications-primer-sample').props.accessibilityLabel).toBe(
      'Пора зняти: макарони. Макарони по-флотськи · крок 5 з 8',
    );
  });

  it('A5 · «Увімкнути сповіщення» and «Не зараз» call their handlers', async () => {
    const { result, onEnable, onNotNow } = renderSheet();
    await result;

    await fireEvent.press(screen.getByTestId('notifications-primer-enable'));
    await fireEvent.press(screen.getByTestId('notifications-primer-not-now'));

    expect(onEnable).toHaveBeenCalledTimes(1);
    expect(onNotNow).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('notifications-primer-settings')).toBeNull();
  });

  it('A5 · after a refusal the main button opens the system settings', async () => {
    const { result, onOpenSettings, onEnable } = renderSheet({ isBlocked: true });
    await result;

    expect(screen.queryByTestId('notifications-primer-enable')).toBeNull();
    await fireEvent.press(screen.getByText('Відкрити налаштування'));

    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    expect(onEnable).not.toHaveBeenCalled();
  });
});
