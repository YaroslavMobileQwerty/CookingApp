import { fireEvent, render, screen } from '@testing-library/react-native';

import { GeneralSettings } from '~/screens/PeopleScreens/Settings/sections/GeneralSettings';
import i18n from '~/shared/i18n';
import { palette } from '~/shared/ui/styles/tokens';

describe('GeneralSettings', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('I5 · shows the units and the language with their current values', async () => {
    await render(
      <GeneralSettings
        units="metric"
        languageName="Українська"
        onUnitsChange={jest.fn()}
        onLanguage={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Мова, Українська' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Метричні' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
    // The chosen unit system is marked with the accent, not with graphite.
    expect(screen.getByTestId('settings-units-metric')).toHaveStyle({
      backgroundColor: palette.blue,
    });
  });

  it('I5 · reports the unit system and the language row', async () => {
    const onUnitsChange = jest.fn();
    const onLanguage = jest.fn();
    await render(
      <GeneralSettings
        units="metric"
        languageName="Українська"
        onUnitsChange={onUnitsChange}
        onLanguage={onLanguage}
      />,
    );

    await fireEvent.press(screen.getByTestId('settings-units-imperial'));
    await fireEvent.press(screen.getByTestId('settings-language'));

    expect(onUnitsChange).toHaveBeenCalledWith('imperial');
    expect(onLanguage).toHaveBeenCalled();
  });
});
