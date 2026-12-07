import { photoCredits, recipePhotoFiles } from '~/domain/recipe/media';

import { recipe, step } from './fixtures';

const CC = 'CC BY-SA 4.0';

describe('recipe photos', () => {
  it('lists the cover and every step photo once', () => {
    const withPhotos = recipe(
      'r',
      [
        step('s1', { photo: { file: 'base/r/s1.jpg' } }),
        step('s2'),
        step('s3', { photo: { file: 'base/r/s1.jpg' } }),
      ],
      { coverPhoto: 'base/r/cover.jpg' },
    );

    expect(recipePhotoFiles(withPhotos)).toEqual(['base/r/cover.jpg', 'base/r/s1.jpg']);
    expect(recipePhotoFiles(recipe('bare', [step('s1')]))).toEqual([]);
  });

  it('D1 · «Джерело» credits each author and licence once, cover first', () => {
    const credited = recipe(
      'r',
      [
        step('s1', { photo: { file: 'a', author: 'Bob', license: CC } }),
        step('s2', { photo: { file: 'b', author: 'Ann', license: CC } }),
        step('s3', { photo: { file: 'c' } }),
      ],
      { coverPhoto: 'cover', coverCredit: { author: 'Ann', license: CC, sourceUrl: 'https://x' } },
    );

    expect(photoCredits(credited)).toEqual([
      { author: 'Ann', license: CC },
      { author: 'Bob', license: CC },
    ]);
  });

  it('D1 · a cover credit without a cover is not shown', () => {
    expect(photoCredits(recipe('r', [step('s1')], { coverCredit: { author: 'Ann' } }))).toEqual([]);
  });
});
