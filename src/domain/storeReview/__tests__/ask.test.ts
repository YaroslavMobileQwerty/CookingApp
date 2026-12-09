import { shouldAskForReview } from '~/domain/storeReview/ask';

const ask = (finishedCookings: number, askedCount: number, ratings: number[] = []) =>
  shouldAskForReview({ finishedCookings, askedCount, ratings });

describe('F7 · «Готово»: the store rating request', () => {
  it('waits for the second finished cooking', () => {
    expect(ask(1, 0)).toBe(false);
    expect(ask(2, 0)).toBe(true);
  });

  it('asks again from the fifth and the tenth cooking, three times in all', () => {
    expect(ask(4, 1)).toBe(false);
    expect(ask(5, 1)).toBe(true);
    expect(ask(9, 2)).toBe(false);
    expect(ask(10, 2)).toBe(true);
    expect(ask(50, 3)).toBe(false);
  });

  it('a dish rated three stars or lower puts the request off', () => {
    expect(ask(2, 0, [5, 3])).toBe(false);
    expect(ask(2, 0, [1])).toBe(false);
  });

  it('a request put off is made after a later cooking', () => {
    expect(ask(3, 0, [4, 5])).toBe(true);
    expect(ask(7, 1)).toBe(true);
  });
});
