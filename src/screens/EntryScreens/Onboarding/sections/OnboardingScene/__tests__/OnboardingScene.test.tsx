import { act, render, screen } from '@testing-library/react-native';

import { OnboardingScene } from '~/screens/EntryScreens/Onboarding/sections/OnboardingScene';
import i18n from '~/shared/i18n';

const hidden = { includeHiddenElements: true };

describe('OnboardingScene', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('A2 · the parallel scene runs three timers and hides from screen readers', async () => {
    jest.useFakeTimers();
    await render(<OnboardingScene slide="parallel" isActive testID="scene" />);

    expect(screen.getByTestId('scene', hidden).props.accessibilityElementsHidden).toBe(true);
    expect(screen.getByText('паста', hidden)).toBeTruthy();
    expect(screen.getByText('фарш', hidden)).toBeTruthy();
    expect(screen.getByText('цибуля', hidden)).toBeTruthy();
    expect(screen.getByText('07:32', hidden)).toBeTruthy();

    await act(() => jest.advanceTimersByTime(2000));

    expect(screen.getByText('07:30', hidden)).toBeTruthy();
  });

  it('A2 · a scene off screen keeps its clock still', async () => {
    jest.useFakeTimers();
    await render(<OnboardingScene slide="parallel" isActive={false} />);

    await act(() => jest.advanceTimersByTime(2000));

    expect(screen.getByText('07:32', hidden)).toBeTruthy();
  });

  it('A2 · the notebook scene crosses a line out and writes the cook’s own', async () => {
    await render(<OnboardingScene slide="notebook" isActive />);

    expect(screen.getByText('вершки — 200 мл', hidden)).toBeTruthy();
    expect(screen.getByText('сметана', hidden)).toBeTruthy();
    expect(screen.getByText('часнику — вдвічі більше!', hidden)).toBeTruthy();
  });

  it('A2 · the discover scene shows products, a recipe and the shopping line', async () => {
    await render(<OnboardingScene slide="discover" isActive />);

    expect(screen.getByText('броколі', hidden)).toBeTruthy();
    expect(screen.getByText('Курка з рисом і броколі', hidden)).toBeTruthy();
    expect(screen.getByText('Бракує соєвого соусу — у покупки', hidden)).toBeTruthy();
  });
});
