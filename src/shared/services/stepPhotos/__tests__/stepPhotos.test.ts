import { localStepPhoto } from '~/shared/services/stepPhotos';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';

describe('localStepPhoto', () => {
  beforeEach(() => {
    useRecipeMediaStore.setState({ byPath: {} });
  });

  it('F2 · shows only a photo that is already on the device', () => {
    expect(localStepPhoto(undefined)).toBeUndefined();
    expect(localStepPhoto({ file: 'base/omelette/s1.jpg' })).toBeUndefined();
    expect(localStepPhoto({ file: 'file:///photos/omelette.jpg' })).toBe(
      'file:///photos/omelette.jpg',
    );
    expect(localStepPhoto({ file: '/photos/omelette.jpg' })).toBe('file:///photos/omelette.jpg');
  });

  it('F2 · a stored photo loaded before cooking shows from the image cache', () => {
    useRecipeMediaStore.setState({ byPath: { 'base/omelette/s1.jpg': 'https://signed/s1' } });

    expect(localStepPhoto({ file: 'base/omelette/s1.jpg' })).toBe('https://signed/s1');
  });
});
