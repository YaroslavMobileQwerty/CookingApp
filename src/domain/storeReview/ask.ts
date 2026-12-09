// F7 · «Готово» (docs/06-interactions/F-cooking.md): when the store's own rating dialog is asked
// for. The system decides whether it appears and never tells whether the person rated, so the app
// only counts its own requests.

// How many finished cookings each of the three requests waits for.
export const REVIEW_ASK_AFTER = [2, 5, 10] as const;

// A dish rated this low on F7 puts the request off until a later cooking.
export const LOW_RATING_MAX = 3;

export interface ReviewAskInput {
  finishedCookings: number;
  // Requests already made on this device.
  askedCount: number;
  // The stars given on this F7; a dish without stars is left out.
  ratings: readonly number[];
}

export const shouldAskForReview = ({
  finishedCookings,
  askedCount,
  ratings,
}: ReviewAskInput): boolean => {
  const dueAfter = REVIEW_ASK_AFTER[askedCount];
  if (dueAfter === undefined || finishedCookings < dueAfter) return false;
  return ratings.every(rating => rating > LOW_RATING_MAX);
};
