import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';

import { getIsOnline, setMockOnline, subscribeNetwork } from '~/shared/services/network';

type DeviceListener = (state: NetInfoState) => void;

const deviceState = (isConnected: boolean | null, isInternetReachable: boolean | null) =>
  ({ isConnected, isInternetReachable }) as NetInfoState;

describe('network', () => {
  let emit: DeviceListener = () => undefined;

  beforeEach(() => {
    jest.mocked(NetInfo.addEventListener).mockImplementation(listener => {
      emit = listener;
      return jest.fn();
    });
  });

  afterEach(() => {
    emit(deviceState(true, true));
    setMockOnline(true);
  });

  it('J2 · follows the device going offline and back', () => {
    const listener = jest.fn();
    const stop = subscribeNetwork(listener);

    emit(deviceState(false, false));
    expect(getIsOnline()).toBe(false);
    expect(listener).toHaveBeenLastCalledWith(false);

    emit(deviceState(true, true));
    expect(getIsOnline()).toBe(true);
    expect(listener).toHaveBeenLastCalledWith(true);
    stop();
  });

  it('treats an unknown state as online and Wi-Fi without internet as offline', () => {
    const stop = subscribeNetwork(jest.fn());

    emit(deviceState(null, null));
    expect(getIsOnline()).toBe(true);
    emit(deviceState(true, false));
    expect(getIsOnline()).toBe(false);
    stop();
  });

  it('a development build can pretend to be offline until switched back', () => {
    const listener = jest.fn();
    const stop = subscribeNetwork(listener);

    setMockOnline(false);
    expect(getIsOnline()).toBe(false);
    expect(listener).toHaveBeenLastCalledWith(false);

    setMockOnline(true);
    expect(getIsOnline()).toBe(true);
    stop();
  });
});
