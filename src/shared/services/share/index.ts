import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { Platform, Share } from 'react-native';

import { getConfig } from '~/shared/config/environment';
import { reportError } from '~/shared/services/crashReporting';
import { isDeviceFile } from '~/shared/services/sync/photos';

// The system share sheet with a link to the recipe (F7 · «Поділитись»). The link is the app's own
// deep link until the public web address of a recipe is decided (docs/owner-questions.md).

export const recipeLink = (recipeId: string) => Linking.createURL(`recipe/${recipeId}`);

// I1 / I2 «Поділитись профілем» and I3 «Запросити посиланням»: the profile, with an invite token
// when it is an invitation (J · «Посилання-запрошення в друзі»).
export const profileLink = (userId: string, inviteToken?: string) =>
  Linking.createURL(`user/${userId}`, inviteToken ? { queryParams: { invite: inviteToken } } : {});

// The share sheet with a link and a line of text before it. True when the person picked a target.
export const shareLink = async (input: { message: string; url: string }): Promise<boolean> => {
  try {
    const result = await Share.share({ message: `${input.message}\n${input.url}`, url: input.url });
    return result.action === Share.sharedAction;
  } catch (error) {
    reportError(error, 'share.link');
    return false;
  }
};

// True when the person picked a target; false when they closed the sheet or it failed.
export const shareRecipe = async (input: { title: string; recipeId: string }): Promise<boolean> => {
  const url = recipeLink(input.recipeId);
  try {
    const result = await Share.share({
      title: input.title,
      message: `${input.title}\n${url}`,
      url,
    });
    return result.action === Share.sharedAction;
  } catch (error) {
    reportError(error, 'share.recipe');
    return false;
  }
};

// The store the sender's phone uses: the App Store from an iPhone, Google Play from Android.
// Until the App Store number is set (APP_STORE_ID), the App Store search for the app's name.
const APP_NAME = 'CookMore';

export const storeLink = (): string => {
  const { appStoreId, androidPackage } = getConfig();
  if (Platform.OS === 'ios') {
    return appStoreId
      ? `https://apps.apple.com/app/id${appStoreId}`
      : `https://apps.apple.com/search?term=${APP_NAME}`;
  }
  return androidPackage
    ? `https://play.google.com/store/apps/details?id=${androidPackage}`
    : `https://play.google.com/store/search?q=${APP_NAME}&c=apps`;
};

// F7 · the postcard as a picture in a temporary file, to send in place of the bare photo. Null
// when it could not be drawn: the caller sends the photo itself.
export const capturePostcard = async (
  view: Parameters<typeof captureRef>[0],
): Promise<string | null> => {
  try {
    const uri = await captureRef(view, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
    return uri.startsWith('/') ? `file://${uri}` : uri;
  } catch (error) {
    reportError(error, 'share.postcard');
    return null;
  }
};

// The photo of the result as a `file://` URL and its type, for the share sheet.
const photoFile = (uri: string): { url: string; mimeType: string } | null => {
  const url = uri.startsWith('/') ? `file://${uri}` : uri;
  if (!url.startsWith('file://')) return null;
  const extension = /\.(png|webp)(?:\?.*)?$/i.exec(url)?.[1]?.toLowerCase();
  return { url, mimeType: extension ? `image/${extension}` : 'image/jpeg' };
};

// F7 «Поділитись»: a line about the dish, the store link and the photo of the result when there
// is one on this device. An iPhone sends the three together. On Android the system sheet of
// React Native takes text only, so a photo goes through expo-sharing, which sends the file alone:
// the line and the link go with it only on the postcard itself. Without a photo both send the
// text. True when the person picked a target (on Android with a photo: when the sheet closed).
export const shareCookedResult = async (input: {
  message: string;
  photoUri?: string;
}): Promise<boolean> => {
  const message = `${input.message}\n${storeLink()}`;
  const photo = input.photoUri && isDeviceFile(input.photoUri) ? input.photoUri : undefined;
  try {
    if (photo && Platform.OS === 'android') {
      const file = photoFile(photo);
      if (file && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(file.url, { mimeType: file.mimeType, dialogTitle: input.message });
        return true;
      }
    }
    const file = photo && Platform.OS === 'ios' ? photoFile(photo) : null;
    const result = await Share.share(file ? { message, url: file.url } : { message });
    return result.action === Share.sharedAction;
  } catch (error) {
    reportError(error, 'share.result');
    return false;
  }
};

// G1 «Поділитись»: the shopping list as plain text. True when the person picked a target.
export const shareShoppingList = async (input: {
  title: string;
  text: string;
}): Promise<boolean> => {
  try {
    const result = await Share.share({ title: input.title, message: input.text });
    return result.action === Share.sharedAction;
  } catch (error) {
    reportError(error, 'share.shopping');
    return false;
  }
};

export const collectionLink = (collectionId: string) =>
  Linking.createURL(`book/collection/${collectionId}`);

// H2 «Поділитись»: the collection's name, its public recipes and the link. True when the person
// picked a target.
export const shareCollection = async (input: {
  name: string;
  collectionId: string;
  recipes: readonly { title: string; recipeId: string }[];
}): Promise<boolean> => {
  const url = collectionLink(input.collectionId);
  const lines = input.recipes.map(recipe => `• ${recipe.title} ${recipeLink(recipe.recipeId)}`);
  try {
    const result = await Share.share({
      title: input.name,
      message: [input.name, ...lines, url].join('\n'),
      url,
    });
    return result.action === Share.sharedAction;
  } catch (error) {
    reportError(error, 'share.collection');
    return false;
  }
};
