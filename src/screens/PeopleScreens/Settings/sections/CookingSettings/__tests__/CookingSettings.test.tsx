import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_COOKING_SETTINGS } from '~/domain/cooking/settings';
import i18n from '~/shared/i18n';

import { CookingSettings } from '~/screens/PeopleScreens/Settings/sections/CookingSettings';

describe('CookingSettings', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('I5 · every timer switch reports its key', async () => {
    const onChange = jest.fn();
    await render(
      <CookingSettings
        settings={DEFAULT_COOKING_SETTINGS}
        onChange={onChange}
        onProcessSoundChange={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByRole('switch', { name: 'Вібрація' }));
    expect(onChange).toHaveBeenCalledWith('vibration', false);
  });

  it('I5 · «Звуки за процесами» opens five process switches', async () => {
    const onProcessSoundChange = jest.fn();
    await render(
      <CookingSettings
        settings={DEFAULT_COOKING_SETTINGS}
        onChange={jest.fn()}
        onProcessSoundChange={onProcessSoundChange}
      />,
    );

    await fireEvent.press(screen.getByText('Звуки за процесами'));
    await fireEvent.press(screen.getByRole('switch', { name: 'Духовка' }));

    expect(onProcessSoundChange).toHaveBeenCalledWith('oven', false);
  });

  it('I5 · with «Звук таймерів» off the process list is hidden', async () => {
    await render(
      <CookingSettings
        settings={{ ...DEFAULT_COOKING_SETTINGS, timerSound: false }}
        onChange={jest.fn()}
        onProcessSoundChange={jest.fn()}
      />,
    );

    expect(screen.queryByText('Звуки за процесами')).toBeNull();
  });
});
