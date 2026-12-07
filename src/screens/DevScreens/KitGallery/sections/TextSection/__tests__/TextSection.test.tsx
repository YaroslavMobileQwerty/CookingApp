import { render, screen } from '@testing-library/react-native';

import { TextSection } from '~/screens/DevScreens/KitGallery/sections/TextSection';
import i18n from '~/shared/i18n';
import { TEXT_VARIANTS } from '~/shared/ui/components/StyledText/styles';

describe('TextSection', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows every typography variant by name', async () => {
    await render(<TextSection />);

    for (const variant of TEXT_VARIANTS) {
      expect(screen.getByText(variant)).toBeTruthy();
    }
    expect(screen.getAllByText('Збий яйця з молоком').length).toBeGreaterThan(0);
  });
});
