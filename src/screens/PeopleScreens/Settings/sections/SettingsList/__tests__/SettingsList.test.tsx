import { fireEvent, render, screen } from '@testing-library/react-native';

import { SettingsList } from '~/screens/PeopleScreens/Settings/sections/SettingsList';
import i18n from '~/shared/i18n';

import type { SettingsListProps } from '~/screens/PeopleScreens/Settings/sections/SettingsList/types';

const renderList = (props: Partial<SettingsListProps> = {}) => {
  const handlers = {
    onAccount: jest.fn(),
    onTastes: jest.fn(),
    onUnitsChange: jest.fn(),
    onLanguage: jest.fn(),
    onSubscription: jest.fn(),
  };
  const result = render(
    <SettingsList units="metric" languageName="Українська" {...handlers} {...props} />,
  );
  return { result, ...handlers };
};

describe('SettingsList', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows the rows with their current values', async () => {
    const { result } = renderList({ accountSubtitle: 'cook@example.com' });
    await result;

    expect(screen.getByRole('button', { name: 'Акаунт, cook@example.com' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Мова, Українська' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Метричні' }).props.accessibilityState).toMatchObject({
      selected: true,
    });
  });

  it('reports each row', async () => {
    const { result, onAccount, onTastes, onUnitsChange, onLanguage } = renderList();
    await result;

    await fireEvent.press(screen.getByTestId('settings-account'));
    await fireEvent.press(screen.getByTestId('settings-tastes'));
    await fireEvent.press(screen.getByTestId('settings-units-imperial'));
    await fireEvent.press(screen.getByTestId('settings-language'));

    expect(onAccount).toHaveBeenCalled();
    expect(onTastes).toHaveBeenCalled();
    expect(onUnitsChange).toHaveBeenCalledWith('imperial');
    expect(onLanguage).toHaveBeenCalled();
  });
});
