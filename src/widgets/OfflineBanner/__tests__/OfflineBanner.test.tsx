import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { useNetworkStore } from '~/shared/store/network';
import { OfflineBanner } from '~/widgets/OfflineBanner';

describe('OfflineBanner', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('J2 · stays hidden while the network is there', async () => {
    useNetworkStore.setState({ isOnline: true, offlineSince: null });
    await render(<OfflineBanner screen="C1" onPress={jest.fn()} onTrack={jest.fn()} />);

    expect(screen.queryByTestId('offline-banner')).toBeNull();
  });

  it('J2 · «Немає мережі» leads to the book and reports the screen', async () => {
    useNetworkStore.setState({ isOnline: false, offlineSince: 0 });
    const onPress = jest.fn();
    const onTrack = jest.fn();
    await render(<OfflineBanner screen="C1" onPress={onPress} onTrack={onTrack} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Немає мережі' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onTrack).toHaveBeenCalledWith('offline_banner_tapped', { screen: 'C1' });
  });
});
