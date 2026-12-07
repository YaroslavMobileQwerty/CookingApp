import { fireEvent, render, screen } from '@testing-library/react-native';

import type { MiniPanelView } from '~/domain/cooking/view';
import i18n from '~/shared/i18n';
import { CookingMiniPanel } from '~/widgets/CookingMiniPanel';

const timer: NonNullable<MiniPanelView['timer']> = {
  stepId: 'boil',
  label: 'макарони',
  call: 'Пора злити',
  ink: 'first',
  process: 'pot',
  status: 'running',
  remainingSec: 204,
  overdueSec: 0,
  progress: 0.4,
};
const step = { index: 4, total: 7, title: 'Посмаж фарш', ink: 'first', process: 'pan' } as const;

describe('CookingMiniPanel', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F8 · shows the current step when no timer runs', async () => {
    const onPress = jest.fn();
    await render(
      <CookingMiniPanel
        view={{ state: 'idle', moreCount: 0, step }}
        onPress={onPress}
        onAcknowledge={jest.fn()}
        testID="mini"
      />,
    );

    expect(screen.getByText('Крок 4 з 7 · Посмаж фарш')).toBeTruthy();
    expect(screen.queryByTestId('mini-acknowledge')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Відкрити готування' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('F8 · shows the nearest timer in its ink with a counter for the rest', async () => {
    await render(
      <CookingMiniPanel
        view={{ state: 'running', moreCount: 2, timer, step }}
        onPress={jest.fn()}
        onAcknowledge={jest.fn()}
      />,
    );

    expect(screen.getByText('03:24')).toBeTruthy();
    expect(screen.getByText('макарони')).toBeTruthy();
    expect(screen.getByText('+2')).toBeTruthy();
    expect(screen.getByText('Крок 4 з 7 · Посмаж фарш')).toBeTruthy();
  });

  it('F8 · a ringing timer gets the confirm button, which does not open F2', async () => {
    const onPress = jest.fn();
    const onAcknowledge = jest.fn();
    await render(
      <CookingMiniPanel
        view={{ state: 'ringing', moreCount: 0, timer: { ...timer, status: 'ringing' } }}
        onPress={onPress}
        onAcknowledge={onAcknowledge}
      />,
    );

    expect(screen.getByText('Пора злити')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Підтвердити макарони' }));
    expect(onAcknowledge).toHaveBeenCalledWith('boil');
    expect(onPress).not.toHaveBeenCalled();
  });
});
