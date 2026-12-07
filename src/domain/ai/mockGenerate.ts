import type { Ingredient, Recipe, RecipeLocale, Step, Track } from '~/domain/recipe/types';

import { chipServings, type GenerateRequest, QUICK_MINUTES } from './generate';
import type { ParallelizeResult, UncertainMark } from './parallelize';

// A stand-in for the model while no provider is chosen (docs/05-open-questions.md, question 36):
// it answers E6 with a small recipe on two tracks built from the request, so generation, E7 and
// saving work end to end. It is mock data and never ships to users.

interface MockWords {
  board: string;
  pan: string;
  prepTitle: string;
  prepText: string;
  cookTitle: string;
  cookText: string;
  timer: string;
  serveTitle: string;
  serveText: string;
  fallbackTitle: string;
}

const WORDS: Record<RecipeLocale, MockWords> = {
  uk: {
    board: 'Дошка',
    pan: 'Сковорідка',
    prepTitle: 'Готуємо продукти',
    prepText: 'Помийте й наріжте продукти.',
    cookTitle: 'Тушкуємо',
    cookText: 'Викладіть продукти на сковорідку й тушкуйте під кришкою.',
    timer: 'Тушкується',
    serveTitle: 'Подаємо',
    serveText: 'Посоліть до смаку й подавайте.',
    fallbackTitle: 'Страва з того, що є',
  },
  en: {
    board: 'Board',
    pan: 'Pan',
    prepTitle: 'Prepare the products',
    prepText: 'Wash and chop the products.',
    cookTitle: 'Braise',
    cookText: 'Put the products in the pan and braise under a lid.',
    timer: 'Braising',
    serveTitle: 'Serve',
    serveText: 'Salt to taste and serve.',
    fallbackTitle: 'A dish from what you have',
  },
  de: {
    board: 'Brett',
    pan: 'Pfanne',
    prepTitle: 'Zutaten vorbereiten',
    prepText: 'Zutaten waschen und schneiden.',
    cookTitle: 'Schmoren',
    cookText: 'Zutaten in die Pfanne geben und mit Deckel schmoren.',
    timer: 'Schmort',
    serveTitle: 'Servieren',
    serveText: 'Nach Geschmack salzen und servieren.',
    fallbackTitle: 'Ein Gericht aus dem, was da ist',
  },
  pt: {
    board: 'Tábua',
    pan: 'Frigideira',
    prepTitle: 'Preparar os ingredientes',
    prepText: 'Lave e corte os ingredientes.',
    cookTitle: 'Refogar',
    cookText: 'Coloque os ingredientes na frigideira e refogue tampado.',
    timer: 'Refogando',
    serveTitle: 'Servir',
    serveText: 'Tempere com sal a gosto e sirva.',
    fallbackTitle: 'Um prato com o que você tem',
  },
};

const TITLE_LENGTH = 40;
const SLOW_MINUTES = 25;

const shorten = (text: string): string =>
  text.length <= TITLE_LENGTH ? text : `${text.slice(0, TITLE_LENGTH - 1).trimEnd()}…`;

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const mockGenerate = (
  request: GenerateRequest,
  ids: { recipeId: string; authorId: string },
): ParallelizeResult => {
  const words = WORDS[request.locale];
  const prompt = request.prompt.trim();
  const title = capitalize(shorten(prompt || request.products.join(', ') || words.fallbackTitle));
  const ingredients: Ingredient[] = request.products.map((name, index) => ({
    id: `i${index + 1}`,
    name: capitalize(name),
    amount: 1,
    unit: 'pcs',
    optional: false,
  }));
  const ingredientIds = ingredients.map(item => item.id);
  const tracks: Track[] = [
    { id: 't1', kind: 'board', label: words.board },
    { id: 't2', kind: 'pan', label: words.pan },
  ];
  const minutes = request.chips.includes('quick') ? QUICK_MINUTES / 2 : SLOW_MINUTES;
  const steps: Step[] = [
    {
      id: 's1',
      trackId: 't1',
      title: words.prepTitle,
      text: words.prepText,
      process: 'chop',
      attention: 'active',
      dependsOn: [],
      ingredientIds,
    },
    {
      id: 's2',
      trackId: 't2',
      title: words.cookTitle,
      text: words.cookText,
      process: 'simmer',
      attention: 'passive',
      durationSec: minutes * 60,
      timerLabel: words.timer,
      dependsOn: ['s1'],
      ingredientIds: [],
    },
    {
      id: 's3',
      trackId: 't2',
      title: words.serveTitle,
      text: words.serveText,
      process: 'other',
      attention: 'active',
      dependsOn: ['s2'],
      ingredientIds: [],
    },
  ];
  const recipe: Recipe = {
    id: ids.recipeId,
    authorId: ids.authorId,
    title,
    description: '',
    servings: chipServings(request.chips),
    tags: [],
    visibility: 'private',
    locale: request.locale,
    source: { type: 'ai' },
    ingredients,
    tracks,
    steps,
  };
  const uncertain: UncertainMark[] = [{ stepId: 's2', field: 'duration' }];
  return { recipe, uncertain };
};
