import { parsePage } from '../parse';
import { cleanInline, galleries, sections, templateParams } from '../wikitext';
import {
  KOCHWIKI_NO_IMAGE,
  KOCHWIKI_PAGE,
  WIKIBOOKS_PAGE,
  WIKILIVROS_LIST,
  WIKILIVROS_PAGE,
} from './fixtures';

describe('wikitext', () => {
  it('reads links, fraction and degree templates as plain text', () => {
    expect(cleanInline("{{B|1|2}} TL [[Zutat:Kümmel|Kümmel]] bei {{Grad|180}} '''heiß'''")).toBe(
      '1/2 TL Kümmel bei 180 °C heiß',
    );
    expect(cleanInline('300 [[Cookbook: Gram|g]] [[Cookbook:Carrot|carrots]]<ref>x</ref>')).toBe(
      '300 g carrots',
    );
  });

  it('finds template parameters despite nested links and templates', () => {
    expect(templateParams(WIKIBOOKS_PAGE.wikitext, ['recipe summary', 'recipesummary'])).toEqual(
      expect.objectContaining({
        servings: '2',
        image: '[[Image:Glazed carrots.jpg|300px|Glazed carrots]]',
      }),
    );
    expect(templateParams('{{Other|a=1}}', ['Rezept'])).toBeNull();
  });

  it('splits sections and reads galleries', () => {
    const titles = sections(KOCHWIKI_PAGE.wikitext).map(section => section.title);
    expect(titles).toEqual(['', 'Zutaten', 'Für den Dip', 'Kochgeschirr', 'Zubereitung']);
    expect(galleries(KOCHWIKI_PAGE.wikitext, ['Datei'])).toEqual([
      { file: 'Bratkartoffeln01.jpg', caption: 'Kartoffeln pellen und in Scheiben schneiden' },
      { file: 'Bratkartoffeln02.jpg', caption: 'Kartoffelscheiben goldbraun braten' },
    ]);
  });
});

describe('parsePage', () => {
  it('Koch-Wiki: ingredients with groups, steps, gallery photos on their steps', () => {
    const outcome = parsePage('kochwiki', KOCHWIKI_PAGE);
    if (!outcome.ok) throw new Error(outcome.reason);
    const [recipe] = outcome.recipes;
    expect(recipe).toMatchObject({
      title: 'Bratkartoffeln mit Dip',
      locale: 'de',
      servingsText: '4 Portionen',
      image: 'Bratkartoffeln03.jpg',
      pageUrl: 'https://www.kochwiki.org/wiki/Bratkartoffeln_mit_Dip',
      categories: ['Kartoffelgerichte'],
      revisionId: 101,
    });
    expect(recipe!.ingredients).toEqual([
      { line: '800 g festkochende Kartoffeln' },
      { line: '2 Zwiebeln' },
      { line: '2 EL Butterschmalz' },
      { line: '1/2 TL Kümmel' },
      { line: 'Salz nach Geschmack' },
      { line: '200 g Quark', group: 'Für den Dip' },
    ]);
    expect(recipe!.steps.map(step => step.photo)).toEqual([
      undefined,
      'Bratkartoffeln01.jpg',
      'Bratkartoffeln02.jpg',
    ]);
    expect(recipe!.steps[2]!.text).toContain('180 °C');
  });

  it('Koch-Wiki: the placeholder picture is no cover', () => {
    const outcome = parsePage('kochwiki', KOCHWIKI_NO_IMAGE);
    expect(outcome.ok && outcome.recipes[0]!.image).toBeUndefined();
  });

  it('Wikibooks: summary template, numbered steps, a picture under a step', () => {
    const outcome = parsePage('wikibooks', WIKIBOOKS_PAGE);
    if (!outcome.ok) throw new Error(outcome.reason);
    const [recipe] = outcome.recipes;
    expect(recipe).toMatchObject({
      title: 'Glazed Carrots',
      locale: 'en',
      servingsText: '2',
      image: 'Glazed carrots.jpg',
    });
    expect(recipe!.ingredients[0]).toEqual({ line: '300 g (10 oz) carrots, sliced' });
    expect(recipe!.steps).toEqual([
      { text: 'Boil the carrots in salted water for 8 minutes.', photo: 'Carrots draining.jpg' },
      { text: 'Drain, add the butter and honey, and toss over low heat for 2 minutes.' },
    ]);
  });

  it('Wikibooks: a bulleted procedure counts when there are no numbered steps', () => {
    const outcome = parsePage('wikibooks', {
      ...WIKIBOOKS_PAGE,
      wikitext: WIKIBOOKS_PAGE.wikitext.replace(/^# /gm, '* '),
    });
    if (!outcome.ok) throw new Error(outcome.reason);
    expect(outcome.recipes[0]!.steps.map(step => step.text)).toEqual([
      'Boil the carrots in salted water for 8 minutes.',
      'Drain, add the butter and honey, and toss over low heat for 2 minutes.',
    ]);
  });

  it('Wikilivros: each variant becomes a recipe; list pages are skipped', () => {
    const outcome = parsePage('wikilivros', WIKILIVROS_PAGE);
    if (!outcome.ok) throw new Error(outcome.reason);
    expect(outcome.recipes.map(recipe => [recipe.title, recipe.variant])).toEqual([
      ['Bolinho de arroz', 'Bolinho de arroz - 1'],
      ['Bolinho de arroz', 'Bolinho de arroz - 2'],
    ]);
    expect(outcome.recipes[0]!.ingredients).toEqual([
      { line: '2 xícaras de arroz cozido', group: 'Massa' },
      { line: '1 ovo', group: 'Massa' },
      { line: '3 colheres de sopa de farinha de trigo', group: 'Massa' },
      { line: 'sal a gosto' },
    ]);
    expect(outcome.recipes[0]!.steps).toHaveLength(2);

    expect(parsePage('wikilivros', WIKILIVROS_LIST)).toEqual({ ok: false, reason: 'not_a_recipe' });
  });

  it('a page without the recipe template is not a recipe', () => {
    expect(parsePage('kochwiki', { title: 'Hauptseite', wikitext: 'Willkommen' })).toEqual({
      ok: false,
      reason: 'not_a_recipe',
    });
  });
});
