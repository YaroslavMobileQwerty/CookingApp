import { SEARCH_CUISINES, SEARCH_DIETS } from '~/domain/search/filters';

describe('C2 · the cuisine and diet chips (decision 11.12.2026)', () => {
  it('leaves out the A3 options no public recipe has', () => {
    expect(SEARCH_CUISINES).not.toContain('ukrainian');
    expect(SEARCH_CUISINES).not.toContain('georgian');
    expect(SEARCH_DIETS).toEqual(['vegetarian', 'vegan']);
  });

  it('adds the largest cuisines of the base that A3 does not offer', () => {
    expect(SEARCH_CUISINES).toEqual([
      'italian',
      'asian',
      'mexican',
      'french',
      'mediterranean',
      'german',
      'american',
      'brazilian',
    ]);
  });
});
