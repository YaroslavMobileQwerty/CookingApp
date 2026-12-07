import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import type { Recipe } from '~/domain/recipe/types';
import { validateRecipe } from '~/domain/recipe/validate';

import {
  applyEdits,
  editCounts,
  isSameAsOriginal,
  noteFor,
  revertChange,
  revertNote,
  setEdit,
} from '~/domain/notebook/applyEdits';
import { editsFromCopy, editsFromNotes, notesFromEdits } from '~/domain/notebook/diff';
import { record, redo, startHistory, undo } from '~/domain/notebook/history';
import type { NotebookEdit } from '~/domain/notebook/types';
import { rewrittenView } from '~/domain/notebook/view';

const ORIGINAL: Recipe = recipe(
  'r1',
  [
    timerStep('boil', 600, { title: 'Варити', text: 'Варити 10 хв', ingredientIds: ['pasta'] }),
    step('sauce', {
      title: 'Соус',
      text: 'Обсмажити часник',
      dependsOn: ['boil'],
      ingredientIds: ['garlic'],
    }),
    step('mix', { title: 'Змішати', text: 'Змішати все', dependsOn: ['sauce'] }),
  ],
  {
    title: 'Паста',
    source: {
      type: 'api',
      provider: 'wikibooks',
      license: 'CC BY-SA 4.0',
      attribution: 'Wikibooks',
    },
    ingredients: [
      { id: 'pasta', productId: 'p-pasta', name: 'Паста', amount: 200, unit: 'g', optional: false },
      {
        id: 'garlic',
        productId: 'p-garlic',
        name: 'Часник',
        amount: 2,
        unit: 'pcs',
        optional: false,
      },
    ],
  },
);

const COPY = { id: 'c1', authorId: 'u1' };

describe('applyEdits', () => {
  it('without edits gives a copy that points to the original and keeps its licence', () => {
    const copy = applyEdits(ORIGINAL, [], COPY);

    expect(copy).toMatchObject({
      id: 'c1',
      authorId: 'u1',
      title: 'Паста',
      source: {
        type: 'fork',
        parentRecipeId: 'r1',
        license: 'CC BY-SA 4.0',
        attribution: 'Wikibooks',
        modified: true,
      },
    });
    expect(copy.steps).toEqual(ORIGINAL.steps);
  });

  it('«Замінити» changes the title, an ingredient and a step', () => {
    const copy = applyEdits(
      ORIGINAL,
      [
        {
          kind: 'replace',
          target: { kind: 'title' },
          value: { kind: 'title', title: ' Моя паста ' },
        },
        {
          kind: 'replace',
          target: { kind: 'ingredient', id: 'garlic' },
          value: { kind: 'ingredient', name: 'Цибуля', amount: 1, unit: 'pcs' },
        },
        {
          kind: 'replace',
          target: { kind: 'step', id: 'boil' },
          value: { kind: 'step', text: 'Варити 8 хв', durationSec: 480 },
        },
      ],
      COPY,
    );

    expect(copy.title).toBe('Моя паста');
    expect(copy.ingredients[1]).toMatchObject({ name: 'Цибуля', amount: 1, unit: 'pcs' });
    expect(copy.ingredients[1]?.productId).toBeUndefined();
    expect(copy.steps[0]).toMatchObject({
      text: 'Варити 8 хв',
      durationSec: 480,
      timerLabel: 'boil',
    });
  });

  it('«за смаком» leaves no amount, and a step without a duration loses its timer', () => {
    const copy = applyEdits(
      ORIGINAL,
      [
        {
          kind: 'replace',
          target: { kind: 'ingredient', id: 'garlic' },
          value: { kind: 'ingredient', name: 'Часник', amount: 2, unit: 'toTaste' },
        },
        {
          kind: 'replace',
          target: { kind: 'step', id: 'boil' },
          value: { kind: 'step', text: 'Варити' },
        },
      ],
      COPY,
    );

    expect(copy.ingredients[1]).toMatchObject({
      amount: null,
      unit: 'toTaste',
      productId: 'p-garlic',
    });
    expect(copy.steps[0]?.durationSec).toBeUndefined();
    expect(copy.steps[0]?.timerLabel).toBeUndefined();
    expect(validateRecipe(copy)).toEqual([]);
  });

  it('«Закреслити» takes the row out of cooking and keeps the order of the rest', () => {
    const copy = applyEdits(
      ORIGINAL,
      [
        { kind: 'strike', target: { kind: 'ingredient', id: 'garlic' } },
        { kind: 'strike', target: { kind: 'step', id: 'sauce' } },
      ],
      COPY,
    );

    expect(copy.ingredients.map(item => item.id)).toEqual(['pasta']);
    expect(copy.steps.map(item => item.id)).toEqual(['boil', 'mix']);
    expect(copy.steps[1]?.dependsOn).toEqual(['boil']);
    expect(validateRecipe(copy)).toEqual([]);
  });

  it('a struck ingredient leaves the steps that used it', () => {
    const copy = applyEdits(
      ORIGINAL,
      [{ kind: 'strike', target: { kind: 'ingredient', id: 'pasta' } }],
      COPY,
    );

    expect(copy.steps[0]?.ingredientIds).toEqual([]);
  });

  it('«Дописати» adds rows at the end; a new step follows the last one on its track', () => {
    const copy = applyEdits(
      ORIGINAL,
      [
        {
          kind: 'add',
          target: { kind: 'ingredient', id: 'n1' },
          value: { kind: 'ingredient', name: 'Пармезан', amount: 30, unit: 'g' },
        },
        {
          kind: 'add',
          target: { kind: 'step', id: 'n2' },
          value: { kind: 'step', text: 'Посипати сиром' },
        },
      ],
      COPY,
    );

    expect(copy.ingredients.at(-1)).toMatchObject({ id: 'n1', name: 'Пармезан', optional: false });
    expect(copy.steps.at(-1)).toMatchObject({
      id: 'n2',
      title: 'Посипати сиром',
      trackId: 't1',
      dependsOn: ['mix'],
    });
    expect(validateRecipe(copy)).toEqual([]);
  });
});

describe('edit list', () => {
  const strike: NotebookEdit = { kind: 'strike', target: { kind: 'step', id: 'mix' } };
  const note: NotebookEdit = {
    kind: 'note',
    target: { kind: 'step', id: 'mix' },
    text: 'менше солі',
  };

  it('a row keeps one change and one note', () => {
    const replace: NotebookEdit = {
      kind: 'replace',
      target: { kind: 'step', id: 'mix' },
      value: { kind: 'step', text: 'Перемішати' },
    };
    const edits = setEdit(setEdit(setEdit([], strike), note), replace);

    expect(edits).toEqual([replace, note]);
    expect(editCounts(edits)).toEqual({ edits: 1, notes: 1 });
    expect(noteFor(edits, { kind: 'step', id: 'mix' })).toBe('менше солі');
  });

  it('«Повернути як було» drops the change and keeps the note; an added row goes with its note', () => {
    expect(revertChange([strike, note], { kind: 'step', id: 'mix' })).toEqual([note]);
    expect(revertNote([strike, note], { kind: 'step', id: 'mix' })).toEqual([strike]);

    const add: NotebookEdit = {
      kind: 'add',
      target: { kind: 'step', id: 'n1' },
      value: { kind: 'step', text: 'x' },
    };
    const addNote: NotebookEdit = { kind: 'note', target: { kind: 'step', id: 'n1' }, text: 'y' };
    expect(revertChange([add, addNote], { kind: 'step', id: 'n1' })).toEqual([]);
  });

  it('«Назад» / «Вперед» walk through the edits', () => {
    const history = record(record(startHistory([]), [strike]), [strike, note]);

    expect(undo(history).present).toEqual([strike]);
    expect(undo(undo(history)).present).toEqual([]);
    expect(undo(undo(undo(history))).present).toEqual([]);
    expect(redo(undo(history)).present).toEqual([strike, note]);
    expect(record(undo(history), []).future).toEqual([]);
  });
});

describe('isSameAsOriginal', () => {
  it('a replacement that writes back the original is not an edit', () => {
    expect(
      isSameAsOriginal(ORIGINAL, {
        kind: 'replace',
        target: { kind: 'ingredient', id: 'pasta' },
        value: { kind: 'ingredient', name: ' Паста ', amount: 200, unit: 'g' },
      }),
    ).toBe(true);
    expect(
      isSameAsOriginal(ORIGINAL, {
        kind: 'replace',
        target: { kind: 'step', id: 'boil' },
        value: { kind: 'step', text: 'Варити 10 хв', durationSec: 600 },
      }),
    ).toBe(true);
    expect(
      isSameAsOriginal(ORIGINAL, {
        kind: 'replace',
        target: { kind: 'step', id: 'boil' },
        value: { kind: 'step', text: 'Варити 10 хв', durationSec: 540 },
      }),
    ).toBe(false);
    expect(
      isSameAsOriginal(ORIGINAL, { kind: 'strike', target: { kind: 'step', id: 'boil' } }),
    ).toBe(false);
  });
});

describe('editsFromCopy', () => {
  it('reads a saved copy back as the same edits', () => {
    const edits: NotebookEdit[] = [
      { kind: 'replace', target: { kind: 'title' }, value: { kind: 'title', title: 'Моя паста' } },
      {
        kind: 'replace',
        target: { kind: 'ingredient', id: 'pasta' },
        value: { kind: 'ingredient', name: 'Спагеті', amount: 250, unit: 'g' },
      },
      { kind: 'strike', target: { kind: 'ingredient', id: 'garlic' } },
      {
        kind: 'add',
        target: { kind: 'ingredient', id: 'n1' },
        value: { kind: 'ingredient', name: 'Сир', amount: 30, unit: 'g' },
      },
      {
        kind: 'replace',
        target: { kind: 'step', id: 'boil' },
        value: { kind: 'step', text: 'Варити 9 хв', durationSec: 540 },
      },
      { kind: 'strike', target: { kind: 'step', id: 'sauce' } },
      {
        kind: 'add',
        target: { kind: 'step', id: 'n2' },
        value: { kind: 'step', text: 'Посипати', durationSec: undefined },
      },
    ];
    const copy = applyEdits(ORIGINAL, edits, COPY);

    expect(editsFromCopy(ORIGINAL, copy)).toEqual(edits);
    expect(applyEdits(ORIGINAL, editsFromCopy(ORIGINAL, copy), COPY)).toEqual(copy);
  });

  it('notes go to their own records and come back as note edits', () => {
    const edits: NotebookEdit[] = [
      { kind: 'note', target: { kind: 'title' }, text: 'на двох' },
      { kind: 'note', target: { kind: 'step', id: 'mix' }, text: 'менше солі' },
    ];
    let next = 0;
    const notes = notesFromEdits(edits, 'c1', () => `n${(next += 1)}`, 5);

    expect(notes).toEqual([
      { id: 'n1', recipeId: 'c1', target: { kind: 'recipe' }, text: 'на двох', createdAt: 5 },
      {
        id: 'n2',
        recipeId: 'c1',
        target: { kind: 'step', id: 'mix' },
        text: 'менше солі',
        createdAt: 5,
      },
    ]);
    expect(editsFromNotes(notes)).toEqual(edits);
  });
});

describe('rewrittenView', () => {
  it('says which rows of the copy replace, add to or strike the print, and where the notes are', () => {
    const edits: NotebookEdit[] = [
      {
        kind: 'replace',
        target: { kind: 'ingredient', id: 'pasta' },
        value: { kind: 'ingredient', name: 'Паста', amount: 250, unit: 'g' },
      },
      { kind: 'strike', target: { kind: 'step', id: 'boil' } },
      { kind: 'note', target: { kind: 'title' }, text: 'На двох' },
    ];
    const copy = applyEdits(ORIGINAL, edits, { id: 'copy', authorId: 'me' });
    const view = rewrittenView(
      ORIGINAL,
      copy,
      notesFromEdits(edits, 'copy', () => 'n1', 1),
    );

    expect(view.replacedIngredients.get('pasta')?.amount).toBe(200);
    expect(view.struckSteps.map(step => step.id)).toEqual(['boil']);
    expect(view.addedIngredients.size).toBe(0);
    expect(view.notes.get('title')).toBe('На двох');
    expect(view.originalTitle).toBeUndefined();
  });
});
