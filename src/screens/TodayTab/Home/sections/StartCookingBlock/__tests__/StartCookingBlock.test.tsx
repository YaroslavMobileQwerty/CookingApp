import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { StartCookingBlock } from '~/screens/TodayTab/Home/sections/StartCookingBlock';
import i18n from '~/shared/i18n';
import { useReduceMotion } from '~/shared/ui/motion';

let mockIsFocused = true;

jest.mock('expo-router', () => ({ useIsFocused: () => mockIsFocused }));
jest.mock('~/shared/ui/motion', () => ({
  ...jest.requireActual('~/shared/ui/motion'),
  useReduceMotion: jest.fn(() => false),
}));

describe('StartCookingBlock', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(useReduceMotion).mockReturnValue(false);
    mockIsFocused = true;
  });

  afterEach(() => jest.useRealTimers());

  it('B1 · «Обрати рецепт» and the search button call back', async () => {
    const onPick = jest.fn();
    const onSearch = jest.fn();
    await render(<StartCookingBlock onPick={onPick} onSearch={onSearch} />);

    expect(screen.getByRole('header', { name: 'Почати готування' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Обрати рецепт' }));
    await fireEvent.press(screen.getByLabelText('Знайти рецепт'));

    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('B1 · the processes take turns every 3 s: pot, pan, oven, kettle, pot', async () => {
    await render(<StartCookingBlock onPick={jest.fn()} onSearch={jest.fn()} />);
    const shown = () =>
      ['pot', 'pan', 'oven', 'kettle'].find(process =>
        screen.queryByTestId(`home-cooking-process-${process}`, { includeHiddenElements: true }),
      );

    const seen = [shown()];
    for (let turn = 0; turn < 4; turn += 1) {
      await act(async () => {
        jest.advanceTimersByTime(3000);
      });
      seen.push(shown());
    }

    expect(seen).toEqual(['pot', 'pan', 'oven', 'kettle', 'pot']);
  });

  it('B1 · with Reduce Motion on the pot stays', async () => {
    jest.mocked(useReduceMotion).mockReturnValue(true);
    await render(<StartCookingBlock onPick={jest.fn()} onSearch={jest.fn()} />);

    await act(async () => {
      jest.advanceTimersByTime(9000);
    });

    expect(
      screen.getByTestId('home-cooking-process-pot-still', { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it('B1 · the icon rests while the tab is out of sight', async () => {
    mockIsFocused = false;
    await render(<StartCookingBlock onPick={jest.fn()} onSearch={jest.fn()} />);

    await act(async () => {
      jest.advanceTimersByTime(9000);
    });

    expect(
      screen.getByTestId('home-cooking-process-pot-still', { includeHiddenElements: true }),
    ).toBeTruthy();
  });
});
