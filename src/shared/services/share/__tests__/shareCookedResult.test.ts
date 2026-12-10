import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

import { shareCookedResult, storeLink } from '~/shared/services/share';

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('~/shared/config/environment', () => ({
  getConfig: () => ({ appStoreId: '1234567890', androidPackage: 'com.yarapps.cookingapp' }),
}));

const setPlatform = (os: 'ios' | 'android') =>
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });

describe('shareCookedResult', () => {
  const share = jest.spyOn(Share, 'share');

  beforeEach(() => {
    share.mockReset();
    jest.mocked(Sharing.shareAsync).mockClear();
    share.mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  });

  it('links the App Store from an iPhone and sends the photo with the text', async () => {
    setPlatform('ios');
    expect(storeLink()).toBe('https://apps.apple.com/app/id1234567890');

    await expect(
      shareCookedResult({ message: 'Борщ', photoUri: 'file:///photos/borsch.jpg' }),
    ).resolves.toBe(true);
    expect(share).toHaveBeenCalledWith({
      message: 'Борщ\nhttps://apps.apple.com/app/id1234567890',
      url: 'file:///photos/borsch.jpg',
    });
  });

  it('sends the photo from Android through expo-sharing', async () => {
    setPlatform('android');
    await expect(
      shareCookedResult({ message: 'Борщ', photoUri: 'file:///photos/borsch.png' }),
    ).resolves.toBe(true);

    expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///photos/borsch.png', {
      mimeType: 'image/png',
      dialogTitle: 'Борщ',
    });
    expect(share).not.toHaveBeenCalled();
  });

  it('sends the text with the Google Play link from Android without a photo', async () => {
    setPlatform('android');
    await shareCookedResult({ message: 'Борщ' });

    expect(Sharing.shareAsync).not.toHaveBeenCalled();
    expect(share).toHaveBeenCalledWith({
      message: 'Борщ\nhttps://play.google.com/store/apps/details?id=com.yarapps.cookingapp',
    });
  });

  it('leaves out a photo that is not on this device', async () => {
    setPlatform('ios');
    await shareCookedResult({ message: 'Борщ', photoUri: 'user-1/history/borsch.jpg' });

    expect(share).toHaveBeenCalledWith({
      message: 'Борщ\nhttps://apps.apple.com/app/id1234567890',
    });
  });
});
