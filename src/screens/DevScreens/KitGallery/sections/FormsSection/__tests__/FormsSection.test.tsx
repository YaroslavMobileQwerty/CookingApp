import { fireEvent, render, screen } from '@testing-library/react-native';

import { FormsSection } from '~/screens/DevScreens/KitGallery/sections/FormsSection';
import i18n from '~/shared/i18n';

describe('FormsSection', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('keeps the controls live', async () => {
    await render(<FormsSection />);

    await fireEvent.press(screen.getByRole('button', { name: 'Більше' }));
    expect(screen.getByText('3')).toBeTruthy();

    await fireEvent.press(screen.getByRole('radio', { name: 'Імперські' }));
    expect(screen.getByRole('radio', { name: 'Імперські' })).toBeChecked();
    expect(screen.getByText('Напиши назву')).toBeTruthy();
  });
});
