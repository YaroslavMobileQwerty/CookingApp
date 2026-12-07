import bakedChickenPotatoes from './baked-chicken-potatoes.json';
import bakedSalmon from './baked-salmon.json';
import bananaBread from './banana-bread.json';
import boiledRice from './boiled-rice.json';
import borscht from './borscht.json';
import braisedCabbageSausages from './braised-cabbage-sausages.json';
import buckwheatMushrooms from './buckwheat-mushrooms.json';
import bulgurVegetables from './bulgur-vegetables.json';
import cabbageCarrotSalad from './cabbage-carrot-salad.json';
import carbonara from './carbonara.json';
import chickenCutlets from './chicken-cutlets.json';
import chickenNoodleSoup from './chicken-noodle-soup.json';
import cucumberSalad from './cucumber-salad.json';
import deruny from './deruny.json';
import greekSalad from './greek-salad.json';
import mashedPotatoes from './mashed-potatoes.json';
import oatmealBerries from './oatmeal-berries.json';
import olivierSalad from './olivier-salad.json';
import panChickenThighs from './pan-chicken-thighs.json';
import pancakesMlyntsi from './pancakes-mlyntsi.json';
import pastaNavy from './pasta-navy.json';
import pumpkinSoup from './pumpkin-soup.json';
import shakshuka from './shakshuka.json';
import spinachOmelette from './spinach-omelette.json';
import syrnyky from './syrnyky.json';
import vegetableStew from './vegetable-stew.json';

// The reference set (docs/10-implementation-plan.md, П6) bundled with the app: 26 drafts written
// by the agent until the owner has checked them (docs/owner-questions.md, П4). The first four
// keep their places, because tests and the e2e run lean on them. Each is parsed and validated
// before use (`shared/api/recipes.ts`).
export const REFERENCE_RECIPES: unknown[] = [
  pastaNavy,
  spinachOmelette,
  mashedPotatoes,
  cucumberSalad,
  borscht,
  chickenNoodleSoup,
  buckwheatMushrooms,
  syrnyky,
  chickenCutlets,
  bakedChickenPotatoes,
  boiledRice,
  olivierSalad,
  pancakesMlyntsi,
  oatmealBerries,
  braisedCabbageSausages,
  carbonara,
  vegetableStew,
  bakedSalmon,
  bulgurVegetables,
  greekSalad,
  cabbageCarrotSalad,
  deruny,
  panChickenThighs,
  pumpkinSoup,
  shakshuka,
  bananaBread,
];
