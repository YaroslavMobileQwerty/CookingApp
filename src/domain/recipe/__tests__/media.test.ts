import { photoCredits, recipePhotoFiles, thumbPath } from '~/domain/recipe/media';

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

describe('thumbPath', () => {
  it('puts the small copy in thumb/ next to the photo, always as JPEG', () => {
    expect(thumbPath('base/r1/cover.png')).toBe('base/r1/thumb/cover.jpg');
    expect(thumbPath('u1/r1/abc.jpg')).toBe('u1/r1/thumb/abc.jpg');
    expect(thumbPath('u1/collections/c1/cover.webp')).toBe('u1/collections/c1/thumb/cover.jpg');
  });
});
