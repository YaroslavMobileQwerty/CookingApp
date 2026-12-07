import { fireEvent, render, screen } from '@testing-library/react-native';

import type { StepView } from '~/domain/cooking/view';
import { recipe, step } from '~/domain/recipe/__tests__/fixtures';
import { CookingPlanSheet } from '~/screens/CookingScreens/Cooking/sheets/CookingPlanSheet';
import i18n from '~/shared/i18n';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const omelette = recipe('omelette', [step('whisk'), step('fry')]);
const view = (id: string, index: number, status: StepView['status']): StepView => ({
  step: omelette.steps[index]!,
  recipe: omelette,
  index,
  status,
  ink: 'first',
  dishIndex: 0,
  trackLabel: undefined,
  ingredients: [],
});

const renderSheet = async (planView: 'list' | 'timeline' = 'list') => {
  const handlers = {
    onViewChange: jest.fn(),
    onStepPress: jest.fn(),
    onMarkDone: jest.fn(),
    onSkip: jest.fn(),
    onUndo: jest.fn(),
    onDismiss: jest.fn(),
  };
  await render(
    <CookingPlanSheet
      isOpen
      steps={[view('whisk', 0, 'done'), view('fry', 1, 'todo')]}
      isMultiDish={false}
      forecast="Буде готово о 19:25"
      timelineRows={[]}
      timelineTotalSec={0}
      view={planView}
      {...handlers}
    />,
  );
  return handlers;
};

describe('CookingPlanSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('F5 · a row tap goes to the step; swipe actions follow the status', async () => {
    const handlers = await renderSheet();

    expect(screen.getByText('Буде готово о 19:25')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('plan-row-fry'));
    expect(handlers.onStepPress).toHaveBeenCalledWith(expect.objectContaining({ index: 1 }));

    await fireEvent.press(screen.getByTestId('plan-markDone-fry'));
    await fireEvent.press(screen.getByTestId('plan-skip-fry'));
    await fireEvent.press(screen.getByTestId('plan-undo-whisk'));
    expect(handlers.onMarkDone).toHaveBeenCalledTimes(1);
    expect(handlers.onSkip).toHaveBeenCalledTimes(1);
    expect(handlers.onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('plan-skip-whisk')).toBeNull();
  });

  it('F5 · «Шкала» shows the timeline instead of the list', async () => {
    await renderSheet('timeline');

    expect(screen.getByTestId('plan-timeline')).toBeTruthy();
    expect(screen.queryByTestId('plan-row-fry')).toBeNull();
  });
});
