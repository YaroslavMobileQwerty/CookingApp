import { fireEvent, render, screen } from '@testing-library/react-native';

import { DisplaySection } from '~/screens/DevScreens/KitGallery/sections/DisplaySection';
import i18n from '~/shared/i18n';

describe('DisplaySection', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows the display components with live checklist rows', async () => {
    await render(<DisplaySection />);

    expect(screen.getAllByRole('progressbar', { name: 'Крок 3 з 6' })).toHaveLength(2);
    const spinach = screen.getByRole('checkbox', { name: 'Шпинат, 100 г' });
    await fireEvent.press(spinach);
    expect(screen.getByRole('checkbox', { name: 'Шпинат, 100 г' })).toBeChecked();
  });
});
