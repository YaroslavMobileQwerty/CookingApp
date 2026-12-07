import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { QuickTimerSheet } from '~/screens/TodayTab/Home/sheets/QuickTimerSheet';
import i18n from '~/shared/i18n';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const turn = (testID: string, actionName: 'increment' | 'decrement') =>
  fireEvent(screen.getByTestId(testID), 'accessibilityAction', { nativeEvent: { actionName } });

const props = () => ({
  isOpen: true,
  onProcessSelect: jest.fn(),
  onPresetTap: jest.fn(),
  onStart: jest.fn(),
  onDismiss: jest.fn(),
});

// F10 · Швидкий таймер.
describe('QuickTimerSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('«Запустити» is off at zero time; a preset sets the time and reports it', async () => {
    const handlers = props();
    await render(<QuickTimerSheet {...handlers} />, { wrapper: GestureHandlerRootView });

    await fireEvent.press(screen.getByTestId('quick-timer-start'));
    expect(handlers.onStart).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('quick-timer-preset-300'));
    expect(handlers.onPresetTap).toHaveBeenCalledWith(300);

    await fireEvent.press(screen.getByTestId('quick-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith({
      process: 'other',
      label: 'інше',
      durationSec: 300,
      hasCustomName: false,
    });
  });

  it('process, wheels and name make the timer', async () => {
    const handlers = props();
    await render(<QuickTimerSheet {...handlers} />, { wrapper: GestureHandlerRootView });

    await fireEvent.press(screen.getByTestId('quick-timer-process-boil'));
    expect(handlers.onProcessSelect).toHaveBeenCalledWith('boil');

    await turn('quick-timer-minutes', 'increment');
    await turn('quick-timer-minutes', 'increment');
    await turn('quick-timer-seconds', 'increment');
    await fireEvent.changeText(screen.getByTestId('quick-timer-name'), 'яйця');

    await fireEvent.press(screen.getByTestId('quick-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith({
      process: 'boil',
      label: 'яйця',
      durationSec: 125,
      hasCustomName: true,
    });
  });

  it('the wheels show the preset and start the timer from where they stand', async () => {
    const handlers = props();
    await render(<QuickTimerSheet {...handlers} />, { wrapper: GestureHandlerRootView });

    await fireEvent.press(screen.getByTestId('quick-timer-preset-600'));
    const minutes = screen.getByRole('adjustable', { name: 'хв' });
    expect(minutes.props.accessibilityValue).toEqual({ text: '10 хв' });

    await turn('quick-timer-minutes', 'decrement');
    await turn('quick-timer-seconds', 'increment');
    await turn('quick-timer-seconds', 'increment');
    expect(screen.getByRole('adjustable', { name: 'с' }).props.accessibilityValue).toEqual({
      text: '10 с',
    });

    await fireEvent.press(screen.getByTestId('quick-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith({
      process: 'other',
      label: 'інше',
      durationSec: 550,
      hasCustomName: false,
    });
  });

  it('seconds on top of 180 minutes stay at 3 h', async () => {
    const handlers = props();
    await render(<QuickTimerSheet {...handlers} />, { wrapper: GestureHandlerRootView });

    await turn('quick-timer-seconds', 'increment');
    for (let minute = 0; minute < 180; minute += 1) await turn('quick-timer-minutes', 'increment');
    await turn('quick-timer-minutes', 'increment');

    await fireEvent.press(screen.getByTestId('quick-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith(
      expect.objectContaining({ durationSec: 3 * 60 * 60 }),
    );
  });
});
