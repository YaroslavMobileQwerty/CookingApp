import { render, screen } from '@testing-library/react-native';

import { GLYPHS } from '~/shared/ui/icons/glyphs';
import { Icon } from '~/shared/ui/icons/Icon';

describe('Icon', () => {
  it('is hidden from screen readers when decorative', async () => {
    await render(<Icon name="close" testID="icon" />);

    expect(screen.getByTestId('icon').props.accessible).toBe(false);
  });

  it('is announced as an image when it has a label', async () => {
    await render(<Icon name="bell" accessibilityLabel="Сповіщення" />);

    expect(screen.getByLabelText('Сповіщення')).toBeTruthy();
  });

  it('draws a brand mark as a solid shape', async () => {
    await render(<Icon name="apple" testID="apple" />);

    expect(screen.getByTestId('apple')).toBeTruthy();
    expect(GLYPHS.apple[0]).toMatchObject({ isFilled: true });
  });

  it('has every canvas glyph', () => {
    expect(Object.keys(GLYPHS)).toHaveLength(46);
    expect(GLYPHS.close).toEqual([{ kind: 'path', d: 'M3 3l12 12M15 3L3 15' }]);
  });
});
