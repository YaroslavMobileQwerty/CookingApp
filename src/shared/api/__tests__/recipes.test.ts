import {
  getRecipe,
  listStarterRecipes,
  peekRecipe,
  preloadRecipes,
  rememberPreloaded,
} from '~/shared/api/recipes';

const OMELETTE = 'ref-spinach-omelette';

describe('recipes api', () => {
  it('gives a base recipe in its own language to a Ukrainian reader', async () => {
    const recipe = await getRecipe(OMELETTE, 'uk');
    expect(recipe?.locale).toBe('uk');
    expect(recipe?.title).toBe('Омлет зі шпинатом');
  });

  it('gives the translation to a reader of another release language', async () => {
    const original = await getRecipe(OMELETTE, 'uk');
    const recipe = await getRecipe(OMELETTE, 'en');
    expect(recipe?.locale).toBe('en');
    expect(recipe?.title).toBe('Spinach omelette');
    expect(recipe?.steps[2]?.ringLabel).toBe('The pan is hot');
    // Only the words change: the recipe cooks the same.
    expect(recipe?.steps.map(step => step.durationSec)).toEqual(
      original?.steps.map(step => step.durationSec),
    );
    expect(recipe?.ingredients.map(i => i.amount)).toEqual(
      original?.ingredients.map(i => i.amount),
    );
  });

  it('lists the same recipes in every language', async () => {
    const uk = await listStarterRecipes('uk');
    const de = await listStarterRecipes('de');
    expect(de.map(recipe => recipe.id)).toEqual(uk.map(recipe => recipe.id));
  });

  it('returns null for an unknown recipe', async () => {
    expect(await getRecipe('nope', 'en')).toBeNull();
  });

  it('D1 · a recipe on the device is there at once, without waiting', () => {
    expect(peekRecipe(OMELETTE, 'uk')?.title).toBe('Омлет зі шпинатом');
    expect(peekRecipe('nope', 'uk')).toBeUndefined();
  });

  it('C5 · a recipe already loaded whole is there at once on D1, in its language only', async () => {
    const starter = (await listStarterRecipes('uk')).find(recipe => recipe.id === OMELETTE);
    if (!starter) throw new Error('No omelette');
    const fromBase = { ...starter, id: '6f1c2a40-1111-4c55-9a10-000000000003', title: 'З бази' };
    rememberPreloaded([fromBase], 'uk');
    expect(peekRecipe(fromBase.id, 'uk')?.title).toBe('З бази');
    expect(peekRecipe(fromBase.id, 'en')).toBeUndefined();
  });

  it('preloading asks for nothing that is on the device or not a server recipe', async () => {
    await expect(preloadRecipes([OMELETTE, 'nope'], 'uk')).resolves.toBeUndefined();
  });
});
