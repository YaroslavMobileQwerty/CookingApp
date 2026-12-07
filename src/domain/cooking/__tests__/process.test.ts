import { mainProcess, processGroup } from '~/domain/cooking/process';
import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';

describe('process', () => {
  it('groups processes by their icon and sound', () => {
    expect(processGroup('simmer')).toBe('pot');
    expect(processGroup('fry')).toBe('pan');
    expect(processGroup('chop')).toBe('other');
  });

  it('H1 · the thumbnail shows the longest timed step', () => {
    const dish = recipe('dish', [
      step('cut', { process: 'chop' }),
      timerStep('fry', 120, { process: 'fry' }),
      timerStep('bake', 1200, { process: 'bake' }),
    ]);
    expect(mainProcess(dish)).toBe('oven');
    expect(mainProcess(recipe('salad', [step('cut', { process: 'chop' })]))).toBe('other');
  });
});
