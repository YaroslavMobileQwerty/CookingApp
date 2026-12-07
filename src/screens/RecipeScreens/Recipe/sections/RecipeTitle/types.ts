export interface RecipeTitleProps {
  title: string;
  // «за рецептом …», «за матеріалами …»: where the recipe comes from, when known.
  attribution?: string;
  // «за рецептом …» of a rewritten recipe opens the original.
  onAttributionPress?: () => void;
  // The original's title, struck through above mine, when I wrote another one.
  originalTitle?: string;

  // «15 хв · легко».
  meta: string;
}
