import { render, screen } from '@testing-library/react-native';

import { DISCOVER_DISH_TYPES } from '~/domain/discover/moods';
import { SketchIcon } from '~/widgets/SketchIcon';
import { SKETCH_ART, type SketchName } from '~/widgets/SketchIcon/art';

describe('SketchIcon', () => {
  // C3 «Чого хочеться»: every dish-type tile has its drawing.
  it('has a drawing for every dish type', () => {
    DISCOVER_DISH_TYPES.forEach(dishType => expect(SKETCH_ART).toHaveProperty(dishType));
  });

  it.each(Object.keys(SKETCH_ART) as SketchName[])('draws %s', async art => {
    await render(<SketchIcon art={art} size={36} testID="sketch" />);

    expect(screen.getByTestId('sketch')).toBeTruthy();
  });
});
