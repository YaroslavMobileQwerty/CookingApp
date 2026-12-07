import { fireEvent, render, screen } from '@testing-library/react-native';

import { QuickTimerSheet } from '~/screens/TodayTab/Home/sheets/QuickTimerSheet';
import i18n from '~/shared/i18n';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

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
    await render(<QuickTimerSheet {...handlers} />);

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

  it('process, steppers and name make the timer', async () => {
    const handlers = props();
    await render(<QuickTimerSheet {...handlers} />);

    await fireEvent.press(screen.getByTestId('quick-timer-process-boil'));
    expect(handlers.onProcessSelect).toHaveBeenCalledWith('boil');

    await fireEvent.press(screen.getByTestId('quick-timer-minutes-increase'));
    await fireEvent.press(screen.getByTestId('quick-timer-minutes-increase'));
    await fireEvent.press(screen.getByTestId('quick-timer-seconds-increase'));
    await fireEvent.changeText(screen.getByTestId('quick-timer-name'), 'яйця');

    await fireEvent.press(screen.getByTestId('quick-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith({
      process: 'boil',
      label: 'яйця',
      durationSec: 125,
      hasCustomName: true,
    });
  });
});
