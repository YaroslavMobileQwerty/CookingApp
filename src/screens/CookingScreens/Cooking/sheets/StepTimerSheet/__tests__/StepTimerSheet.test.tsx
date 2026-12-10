import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { StepTimerSheet } from '~/screens/CookingScreens/Cooking/sheets/StepTimerSheet';
import i18n from '~/shared/i18n';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const TARGET = {
  stepId: 's5',
  title: 'Варіння локшини',
  process: 'boil' as const,
  caption: 'Крок 5 · Каструля для локшини',
};

const props = () => ({
  isOpen: true,
  target: TARGET,
  onPresetTap: jest.fn(),
  onStart: jest.fn(),
  onDismiss: jest.fn(),
});

// F2 · «+» біля блоку таймерів.
describe('StepTimerSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('names the timer after the step; only the time is set', async () => {
    const handlers = props();
    await render(<StepTimerSheet {...handlers} />, { wrapper: GestureHandlerRootView });

    expect(screen.getByText('Варіння локшини')).toBeTruthy();
    expect(screen.getByText('Крок 5 · Каструля для локшини')).toBeTruthy();

    // Nothing to start at zero time.
    await fireEvent.press(screen.getByTestId('step-timer-start'));
    expect(handlers.onStart).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('step-timer-preset-600'));
    expect(handlers.onPresetTap).toHaveBeenCalledWith(600);
    await fireEvent.press(screen.getByTestId('step-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith(600);
  });

  it('starts on the step’s own time when it has one', async () => {
    const handlers = props();
    await render(<StepTimerSheet {...handlers} target={{ ...TARGET, durationSec: 480 }} />, {
      wrapper: GestureHandlerRootView,
    });

    await fireEvent.press(screen.getByTestId('step-timer-start'));
    expect(handlers.onStart).toHaveBeenCalledWith(480);
  });
});
