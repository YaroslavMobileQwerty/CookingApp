import type { WikiPage } from '../parse';

// Recipe pages written for these tests in the markup each wiki uses (read 06.12.2026); the text
// is ours, not copied from the wikis.

export const KOCHWIKI_PAGE: WikiPage = {
  title: 'Bratkartoffeln mit Dip',
  revisionId: 101,
  wikitext: `{{Rezept|
 | Menge         = 4 Portionen
 | Zeit          = 40 Minuten
 | Schwierigkeit = leicht
 | Alkohol       = nein
 | Bild          = Bratkartoffeln03.jpg
}}

== Zutaten ==
* 800 g [[Zutat:Kartoffel|festkochende Kartoffeln]]
* 2 [[Zutat:Zwiebel|Zwiebeln]]
* 2 EL [[Zutat:Butterschmalz|Butterschmalz]]
* {{B|1|2}} TL [[Zutat:Kümmel|Kümmel]]
* Salz nach Geschmack

=== Für den Dip ===
* 200 g [[Zutat:Quark|Quark]]

== Kochgeschirr ==
* 1 große Pfanne

== Zubereitung ==
* Die Kartoffeln in der Schale etwa 20 Minuten kochen, abgießen und abkühlen lassen.
* Kartoffeln pellen und in Scheiben schneiden, die Zwiebeln würfeln.
* Butterschmalz in der Pfanne erhitzen und die Kartoffelscheiben bei {{Grad|180}} goldbraun braten.
<gallery>
Datei:Bratkartoffeln01.jpg|Kartoffeln pellen und in Scheiben schneiden
Datei:Bratkartoffeln02.jpg|Kartoffelscheiben goldbraun braten
</gallery>

[[Kategorie:Kartoffelgerichte]]
`,
};

export const KOCHWIKI_NO_IMAGE: WikiPage = {
  title: 'Gurkenwasser',
  wikitext: `{{Rezept|
 | Menge = 1 Krug
 | Bild  = Kein_Bild.png
}}
== Zutaten ==
* 1 [[Zutat:Gurke|Gurke]]
* 1 l Wasser
== Zubereitung ==
* Die Gurke in Scheiben schneiden und mit dem Wasser 1 Stunde ziehen lassen.
`,
};

export const WIKIBOOKS_PAGE: WikiPage = {
  title: 'Cookbook:Glazed Carrots',
  revisionId: 202,
  wikitext: `{{recipesummary
| category = Vegetable recipes
| servings = 2
| time = 20 minutes
| difficulty = 2
| Image = [[Image:Glazed carrots.jpg|300px|Glazed carrots]]|
}}
{{recipe}} | [[Cookbook:Vegetables|Vegetables]]

== Ingredients ==
* 300 [[Cookbook: Gram|g]] (10 [[Cookbook: Ounce|oz]]) [[Cookbook:Carrot|carrots]], sliced
* 1 [[Cookbook:Tablespoon|tbsp]] butter
* 1 tsp honey
* a pinch of salt

== Procedure ==
# Boil the carrots in salted water for 8 minutes.
[[File:Carrots draining.jpg|thumb|Draining]]
# Drain, add the butter and honey, and toss over low heat for 2 minutes.

[[Category:Carrot recipes]]
`,
};

export const WIKILIVROS_PAGE: WikiPage = {
  title: 'Livro de receitas/Bolinho de arroz',
  wikitext: `{{Navegação|[[Livro de receitas/Índice|<<< Índice]]}}

== Bolinho de arroz - 1 ==
==='''Ingredientes e Preparo:'''===
* Massa:
** 2 xícaras de arroz cozido
** 1 ovo
** 3 colheres de sopa de farinha de trigo
* sal a gosto
:'''Preparo:'''
# Misture o arroz, o ovo e a farinha.
# Frite as bolinhas em óleo quente por 3 minutos.

== Bolinho de arroz - 2 ==
==='''Ingredientes e Preparo:'''===
* 1 xícara de arroz cozido
* 1/2 xícara de queijo ralado
:'''Preparo:'''
# Misture tudo e asse a 200 graus por 15 minutos.

{{AutoCat}}
[[Categoria:Bolinhos|{{SUBPAGENAME}}]]
`,
};

export const WIKILIVROS_LIST: WikiPage = {
  title: 'Livro de receitas/Bolinhos',
  wikitext: `{{Livro de receitas/Lista}}\n[[Categoria:Bolinhos]]\n`,
};

// The file pages the media stage reads, as the API reports them.
export const FILE_INFO = {
  'Bratkartoffeln03.jpg': { artist: '<a href="//x">Anna Beispiel</a>', license: 'CC BY-SA 3.0' },
  'Bratkartoffeln01.jpg': { artist: 'Anna Beispiel', license: 'CC BY-SA 3.0' },
  'Bratkartoffeln02.jpg': { artist: 'Anna Beispiel', license: 'All rights reserved' },
} as const;
