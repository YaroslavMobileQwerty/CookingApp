import { render, screen } from '@testing-library/react-native';

import { KitSection } from '~/screens/DevScreens/KitGallery/sections/KitSection';
import { StyledText } from '~/shared/ui/components/StyledText';

describe('KitSection', () => {
  it('heads its samples with the component name', async () => {
    await render(
      <KitSection name="Button">
        <StyledText variant="body">Зразок</StyledText>
      </KitSection>,
    );

    expect(screen.getByRole('header', { name: 'Button' })).toBeTruthy();
    expect(screen.getByText('Зразок')).toBeTruthy();
  });
});
