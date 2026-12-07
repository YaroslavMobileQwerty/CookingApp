import * as Linking from 'expo-linking';
import { Share } from 'react-native';

import { reportError } from '~/shared/services/crashReporting';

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
