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

  it('draws the outline empty after the filled bookmark', async () => {
    const view = await render(<Icon name="bookmarkFilled" testID="bookmark" />);
    await view.rerender(<Icon name="bookmark" testID="bookmark" />);

    // The host path lists `fill` as set explicitly, to no paint.
    const tree = JSON.stringify(screen.toJSON());
    expect(tree.match(/"type":"RNSVGPath"/g)).toHaveLength(1);
    expect(tree).toContain('"fill":null,"propList":["fill"]');
  });

  it('has every canvas glyph', () => {
    expect(Object.keys(GLYPHS)).toHaveLength(50);
    expect(GLYPHS.close).toEqual([{ kind: 'path', d: 'M3 3l12 12M15 3L3 15' }]);
  });
});
