import { render, screen } from '@testing-library/react-native';

import { IconsSection } from '~/screens/DevScreens/KitGallery/sections/IconsSection';
import { GLYPHS } from '~/shared/ui/icons/glyphs';

describe('IconsSection', () => {
  it('names every interface icon', async () => {
    await render(<IconsSection />);

    for (const name of Object.keys(GLYPHS)) {
      expect(screen.getByText(name)).toBeTruthy();
    }
  });
});
