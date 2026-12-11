import type { ProcessGroup } from '~/domain/cooking/process';

export interface RecipeCardProps {
  title: string;
  // «35 хв».
  meta: string;
  // «2 процеси паралельно», when two or more timers run at once.
  parallel?: string;
  // The recipe's main process, drawn on the thumbnail when there is no cover to show.
  process: ProcessGroup;
  // The recipe's `coverPhoto`.
  coverPhoto?: string;
  // The recipe's `coverBlurhash`, painted while the cover loads.
  coverBlurhash?: string;
  hasDivider: boolean;
  // None: the row is shown but not pressable (F1 · a recipe already in the session).
  onPress?: () => void;
  // H1 «Довгий тап»: the card's menu. Also offered to screen readers as an action named
  // `menuLabel`.
  onLongPress?: () => void;
  menuLabel?: string;
  // C1 and other lists of other people's recipes (README «Картка рецепта»): the author opens their
  // profile, the bookmark saves the recipe or takes it back out.
  author?: RecipeCardAuthor;
  bookmark?: RecipeCardBookmark;
  // H1 «Усі»: where the recipe came from, written by hand after the time.
  mark?: RecipeCardMark;
  testID?: string;
}

export interface RecipeCardMark {
  // «моє», «збережено», «переписано».
  label: string;
  // Blue for a rewritten recipe, grey otherwise.
  isAccent: boolean;
}

export interface RecipeCardAuthor {
  // «Анна К.», already worded by the caller.
  label: string;
  onPress: () => void;
  testID?: string;
}

export interface RecipeCardBookmark {
  isSaved: boolean;
  // «Зберегти» / «Прибрати зі збережених».
  accessibilityLabel: string;
  onPress: () => void;
  testID?: string;
}
