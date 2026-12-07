import { checkedToday, useHomeChecksStore } from '~/shared/store/homeChecks';

const MORNING = new Date(2026, 11, 6, 9, 0).getTime();
const EVENING = new Date(2026, 11, 6, 22, 0).getTime();
const NEXT_DAY = new Date(2026, 11, 7, 8, 0).getTime();

describe('homeChecks store', () => {
  beforeEach(() => {
    useHomeChecksStore.setState({ day: '', byRecipe: {} });
  });

  it('D1 · a mark lasts until the end of the day', () => {
    useHomeChecksStore.getState().toggle('omelette', 'eggs', true, MORNING);
    useHomeChecksStore.getState().toggle('omelette', 'milk', true, MORNING);
    useHomeChecksStore.getState().toggle('omelette', 'milk', false, MORNING);

    expect(checkedToday(useHomeChecksStore.getState(), 'omelette', EVENING)).toEqual(['eggs']);
    expect(checkedToday(useHomeChecksStore.getState(), 'pasta', EVENING)).toEqual([]);
    expect(checkedToday(useHomeChecksStore.getState(), 'omelette', NEXT_DAY)).toEqual([]);
  });

  it('D1 · the first change of a new day drops yesterday’s marks', () => {
    useHomeChecksStore.getState().toggle('omelette', 'eggs', true, MORNING);
    useHomeChecksStore.getState().toggle('pasta', 'salt', true, NEXT_DAY);

    expect(useHomeChecksStore.getState().byRecipe).toEqual({ pasta: ['salt'] });
  });
});
