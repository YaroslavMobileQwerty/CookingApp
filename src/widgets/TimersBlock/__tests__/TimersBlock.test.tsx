import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import type { TimerItem } from '~/widgets/TimerCard/types';
import { TimersBlock } from '~/widgets/TimersBlock';

const timer = (stepId: string, overrides: Partial<TimerItem> = {}): TimerItem => ({
  stepId,
  label: stepId,
  call: 'Пора зняти',
  ink: 'first',
  process: 'pot',
  status: 'running',
  remainingSec: 130,
  overdueSec: 0,
  progress: 0.4,
  ...overrides,
});

describe('TimersBlock', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F2 · shows the dashed placeholder while there are no timers', async () => {
    await render(
      <TimersBlock
        timers={[]}
        isExpanded={false}
        onTimerPress={jest.fn()}
        onTimerLongPress={jest.fn()}
      />,
    );

    expect(screen.getByText("тут з'являться таймери")).toBeTruthy();
  });

  it('F2 · expanded: round cards with the time and the label', async () => {
    await render(
      <TimersBlock
        timers={[timer('макарони'), timer('фарш', { ink: 'second' })]}
        isExpanded
        onTimerPress={jest.fn()}
        onTimerLongPress={jest.fn()}
      />,
    );

    expect(screen.getByTestId('timer-card-макарони')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'макарони, лишилось 02:10' })).toBeTruthy();
  });

  it('F2 · collapsed: «таблетки»; a ringing one says «пора!»', async () => {
    const onPress = jest.fn();
    const ringing = timer('омлет', { status: 'ringing', overdueSec: 42 });
    await render(
      <TimersBlock
        timers={[ringing]}
        isExpanded={false}
        onTimerPress={onPress}
        onTimerLongPress={jest.fn()}
      />,
    );

    expect(screen.getByText('пора!')).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: 'омлет: Пора зняти. Натисни, щоб підтвердити' }),
    );
    expect(onPress).toHaveBeenCalledWith(ringing);
  });

  it('F4 · a ringing card shows the call and the overdue time', async () => {
    await render(
      <TimersBlock
        timers={[timer('омлет', { status: 'ringing', overdueSec: 42 })]}
        isExpanded
        onTimerPress={jest.fn()}
        onTimerLongPress={jest.fn()}
      />,
    );

    expect(screen.getByText('Пора зняти')).toBeTruthy();
    expect(screen.getByText('+0:42')).toBeTruthy();
  });

  it('F2 · a done timer shows «готово»; long press reaches the screen', async () => {
    const onLongPress = jest.fn();
    await render(
      <TimersBlock
        timers={[timer('вода', { status: 'done' })]}
        isExpanded
        onTimerPress={jest.fn()}
        onTimerLongPress={onLongPress}
      />,
    );

    expect(screen.getByText('готово')).toBeTruthy();
    await fireEvent(screen.getByTestId('timer-card-вода'), 'longPress');
    expect(onLongPress).toHaveBeenCalled();
  });

  it('F2 · four timers make two rows of three cells', async () => {
    await render(
      <TimersBlock
        timers={['a', 'b', 'c', 'd'].map(id => timer(id))}
        isExpanded={false}
        onTimerPress={jest.fn()}
        onTimerLongPress={jest.fn()}
        testID="block"
      />,
    );

    expect(screen.getByTestId('block').children).toHaveLength(2);
  });
});
