import { fireEvent, render, screen } from '@testing-library/react-native';

import { ActionsSection } from '~/screens/DevScreens/KitGallery/sections/ActionsSection';
import i18n from '~/shared/i18n';

describe('ActionsSection', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows the button variants and lets chips toggle', async () => {
    await render(<ActionsSection />);

    expect(screen.getByRole('button', { name: 'Видалити рецепт' })).toBeTruthy();
    const vegetarian = screen.getAllByRole('checkbox', { name: 'Вегетаріанське' })[0];
    expect(vegetarian).not.toBeChecked();
    await fireEvent.press(vegetarian!);
    expect(screen.getAllByRole('checkbox', { name: 'Вегетаріанське' })[0]).toBeChecked();
  });
});
