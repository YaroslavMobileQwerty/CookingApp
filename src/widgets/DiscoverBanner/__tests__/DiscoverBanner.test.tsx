import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { DiscoverBanner } from '~/widgets/DiscoverBanner';

describe('DiscoverBanner', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('opens C3', async () => {
    const onPress = jest.fn();
    await render(<DiscoverBanner onPress={onPress} testID="banner" />);

    await fireEvent.press(screen.getByTestId('banner'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('says where it leads', async () => {
    await render(<DiscoverBanner onPress={jest.fn()} isCompact testID="banner" />);

    expect(
      screen.getByLabelText('Не знаю, що хочу. Підберемо рецепт із того, що є вдома'),
    ).toBeTruthy();
  });
});
