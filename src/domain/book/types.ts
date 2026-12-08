// H1 · Книга and H2 · Колекція (docs/06-interactions/H-book.md).

// «Усі» comes first and is where the book opens: every recipe of the book except drafts
// (decision of 07.12.2026).
export const BOOK_SECTIONS = ['all', 'mine', 'saved', 'rewritten', 'drafts'] as const;
export type BookSection = (typeof BOOK_SECTIONS)[number];

// «Нові спершу», «За назвою», «Часто готую».
export const BOOK_SORTS = ['newest', 'title', 'cooked'] as const;
export type BookSort = (typeof BOOK_SORTS)[number];

// H1 «+ Колекція»: «Шторка з полем назви (до 40 символів)».
export const COLLECTION_NAME_MAX_LENGTH = 40;

// H2 «Змінити обкладинку»: a photo of one of the collection's recipes, or one from the gallery.
// Without a cover the collection shows its first recipe.
export type CollectionCover = { kind: 'recipe'; recipeId: string } | { kind: 'photo'; uri: string };

export interface Collection {
  id: string;
  name: string;
  // In the order H2 shows them («Змінити порядок»).
  recipeIds: string[];
  cover?: CollectionCover;
  createdAt: number;
}

// A recipe or a draft as the book lists it.
export interface BookItem {
  id: string;
  title: string;
  ingredientNames: readonly string[];
  // When it came into the book: written, saved, rewritten or started.
  addedAt: number;
}
