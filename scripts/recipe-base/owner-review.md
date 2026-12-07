# Recipe base: owner spot check

A random sample of recipes the pipeline approved. Read each layout against its source page
(or cook it); report a wrong timer, dependency or lost instruction with its id.

## Baklava I

id `f88cbd63-2c3e-59f1-9770-ef33f37bf12c` · [Cookbook:Baklava I](https://en.wikibooks.org/wiki/Cookbook%3ABaklava_I) · 24 servings

### Ingredients
- **i1** 453.6 g phyllo dough → puff-pastry  
  source: 1 pound (454 g) phyllo dough
- **i2** 4 cup walnuts, chopped coarsely → walnut  
  source: 4–5 cup walnuts, chopped coarsely
- **i3** 0.5 cup white granulated sugar → sugar  
  source: ½ cup white granulated sugar
- **i4** 0.25 tsp ground cloves → cloves  
  source: ¼ tsp ground cloves
- **i5** 1 tsp cinnamon → cinnamon  
  source: 1 tsp cinnamon
- **i6** 340.2 g sweet butter → butter  
  source: ¾ pound (340 g) sweet butter
- **i7** 2.5 cup water → (not in catalogue)  
  source: 2 ½ cups of water
- **i8** 3 cup white granulated sugar → sugar  
  source: 3 cups white granulated sugar
- **i9** 3 tsp lemon juice → lemon-juice  
  source: 3 tsp lemon juice
- **i10** 1 tsp vanilla extract → vanilla-extract  
  source: 1 tsp vanilla extract

### Steps
- **s0** [Oven] passive · 10 min · timer «Oven»: Preheat the oven to 300 °F (150 °C).
- **s1** [Bowl] active: Combine nuts, cinnamon, cloves, and sugar.
- **s1b** [Small pot] passive · 3 min · timer «Butter»: Melt butter in a saucepan.
- **s2** [Baking pan] active (after s1b): Use a pastry brush to brush inside of a 14 x 10.5-inch (36 x 27 cm) pan with melted butter.
- **s3** [Baking pan] active (after s2): Line bottom of pan with one piece of phyllo dough. Fold under excess phyllo.
- **s4** [Baking pan] active (after s3): Alternate sides with each piece of phyllo, brushing the top of each layer with melted butter.
- **s5** [Baking pan] active (after s4): Repeat 5 times, making 5 layers.
- **s6** [Baking pan] active (after s5, s1): On the 6th sheet, sprinkle evenly with nut mixture.
- **s7** [Baking pan] active (after s6): Continue until all nut mixture is used and last 6 buttered sheets of phyllo form top crust.
- **s8** [Baking pan] active (after s7): Use a sharp knife to cut into diamond shapes.
- **s9** [Oven] passive · 90 min · timer «Baklava» (after s8, s0): Bake at 300 °F (150 °C) for about 1 ½ hours or until lightly brown.
- **s10** [Large pot] active: Combine syrup ingredients.
- **s10b** [Large pot] passive · 10 min · timer «Syrup» (after s10): Boil syrup for about 10 minutes.
- **s10c** [Large pot] passive · 30 min · timer «Syrup» (after s10b): Allow the syrup to cool.
- **s11** [Baking pan] active (after s9, s10c): Pour cooled syrup over hot pastry. Enjoy!

### Check
- AI unsure: {"stepId":"s0","field":"duration","note":"preheat time estimated"}
- AI unsure: {"stepId":"s1b","field":"duration","note":"time estimated"}
- AI unsure: {"stepId":"s10c","field":"duration","note":"cooling time estimated"}
- normalize: converted (i1) — 1 pound (454 g) phyllo dough
- normalize: range (i2) — 4–5 cup walnuts, chopped coarsely
- normalize: partialProduct (i2) — walnuts, chopped coarsely
- normalize: converted (i6) — ¾ pound (340 g) sweet butter
- normalize: servingsMissing
- decompose: servingsEstimated — 24

## Linseneintopf nach Hausmacherart

id `01244a58-9e79-53da-9531-3051cd4a4e33` · [Linseneintopf nach Hausmacherart](https://www.kochwiki.org/wiki/Linseneintopf_nach_Hausmacherart) · 8 servings

### Ingredients
- **i1** 500 g getrocknete Tellerlinsen → lentils  
  source: 500 g getrocknete Tellerlinsen
- **i2** 1 pcs Schwarte - 500 g geräucherter Bauchspeck → bacon  
  source: 1 Schwarte - 500 g geräucherter Bauchspeck
- **i3** 8 pcs geräucherte Mettenden (etwa 600 g) → smoked-sausages  
  source: 8 geräucherte Mettenden (etwa 600 g)
- **i4** 1 pcs Suppengrün aus Sellerieknolle, Karotten, Lauchzwiebel, Porree und Petersilie → soup-greens  
  source: 1 Suppengrün aus Sellerieknolle, Karotten, Lauchzwiebel, Porree und Petersilie
- **i5** 250 ml Weinessig → vinegar  
  source: 250 ml Weinessig
- **i6** 2 l Wasser → (not in catalogue)  
  source: 2 l Wasser
- **i7** 10 g Salz → salt  
  source: 10 g Salz
- **i8** 10 g Zucker → sugar  
  source: 10 g Zucker
- **i9** 1 pinch schwarzer Pfeffer → black-pepper  
  source: 1 Prise schwarzer Pfeffer
- **i10** 8 pcs Scheiben Bauernbrot → bread  
  source: 8 Scheiben Bauernbrot

### Steps
- **s1** [Topf] passive · 10 min · timer «Wasser»: Das Wasser im Topf zum Kochen bringen.
- **s2** [Brett] active: In der Zwischenzeit den Speck in 8 gleichgroße Stücke schneiden, die Sellerieknolle waschen und putzen und danach in nicht zu große Streifen schneiden.
- **s3** [Topf] active (after s1, s2): Die Linsen, die Speckstücke und die Selleriestreifen in das kochende Wasser geben, danach die Hitze verringern, bis der Topfinhalt nur noch köchelt.
- **s4** [Brett] active: Karotten, Lauchzwiebel, Porree sowie Petersilie waschen. Die Karotten schälen und würfeln. Porreestängel und Lauchzwiebel in schmale Ringe schneiden, die Petersilie fein hacken.
- **s5** [Topf] passive · 25 min · timer «Linsen» (after s3): Die Linsen 25 Minuten köcheln lassen.
- **s5b** [Topf] active (after s5, s4): Nach 25 Minuten köcheln die Karottenwürfel in den Topf dazugeben.
- **s6** [Topf] passive · 10 min · timer «Linsen» (after s5b): Weitere 10 Minuten köcheln lassen (Gesamtkochzeit 35 Minuten).
- **s6b** [Topf] active (after s6, s4): Nun kommen Mettenden, Lauchzwiebel, Porree und Petersilie in den Kochtopf.
- **s7** [Topf] passive · 10 min · timer «Linsen» (after s6b): Weiter köcheln lassen, bis 45 Minuten Kochzeit erreicht sind.
- **s7b** [Topf] active (after s7): Nach 45 Minuten Kochzeit prüfen, ob die Linsen gar sind.
- **s8** [Topf] active (after s7b): Nun den Weinessig untermischen und den Eintopf mit Salz, Zucker und Pfeffer abschmecken.
- **s9** [Topf] active (after s8): Mit dem Bauernbrot zusammen servieren.

### Check
- AI unsure: {"stepId":"s1","field":"duration","note":"Zeit geschätzt"}
- AI unsure: {"stepId":"s7","field":"duration","note":"aus 45 minus 35 Minuten Kochzeit abgeleitet"}
- normalize: partialProduct (i1) — getrocknete Tellerlinsen
- normalize: partialProduct (i2) — Schwarte - 500 g geräucherter Bauchspeck
- normalize: partialProduct (i3) — geräucherte Mettenden (etwa 600 g)
- normalize: partialProduct (i4) — Suppengrün aus Sellerieknolle, Karotten, Lauchzwiebel, Porree und Petersilie

## Egyptian Meatballs (Kofta)

id `9a7738ea-6635-5f8b-90d0-7ceb6c861949` · [Cookbook:Egyptian Meatballs (Kofta)](https://en.wikibooks.org/wiki/Cookbook%3AEgyptian_Meatballs_(Kofta)) · 4 servings

### Ingredients
- **i1** 500 g ground beef or lamb → ground-beef  
  source: 500 grams ground beef or lamb
- **i2** 1 pcs small onion, finely chopped → onion  
  source: 1 small onion, finely chopped
- **i3** 2 pcs garlic cloves, minced → garlic  
  source: 2 garlic cloves, minced
- **i4** 0.25 cup fresh parsley, finely chopped → parsley  
  source: ¼ cup fresh parsley, finely chopped
- **i5** 0.25 cup fresh cilantro, finely chopped → coriander-fresh  
  source: ¼ cup fresh cilantro, finely chopped
- **i6** 1 tsp ground cumin → cumin  
  source: 1 teaspoon ground cumin
- **i7** 1 tsp ground paprika → paprika  
  source: 1 teaspoon ground paprika
- **i8** 0.5 tsp ground cayenne pepper (optional, for added spice) → cayenne  
  source: ½ teaspoon ground cayenne pepper (optional, for added spice)
- **i9** toTaste Salt → salt  
  source: Salt to taste
- **i10** toTaste Pepper → black-pepper  
  source: Pepper to taste
- **i11** toTaste Olive oil, for brushing → olive-oil  
  source: Olive oil, for brushing

### Steps
- **s1** [Bowl] active: In a mixing bowl, combine the ground beef or lamb, finely chopped onion, minced garlic, fresh parsley, fresh cilantro, ground cumin, ground paprika, ground cayenne pepper (if using), salt, and pepper. Mix well until all the ingredients are evenly incorporated.
- **s2** [Bowl] active (after s1): Take a small portion of the meat mixture and shape it into a cylindrical or oval meatball shape. Repeat the process with the remaining meat mixture, shaping them into uniform-sized meatballs.
- **s3** [Skewers] passive · 30 min · timer «skewers»: If using wooden skewers, soak them in water for about 30 minutes to prevent them from burning on the grill.
- **s4** [Grill] passive · 10 min · timer «grill»: Preheat your grill or stovetop grill pan over medium heat.
- **s5** [Skewers] active (after s2, s3): Thread the meatballs onto the skewers, leaving a bit of space between each meatball.
- **s6** [Grill] active (after s4): Brush the grill or grill pan with olive oil to prevent sticking.
- **s7** [Grill] passive · 10 min · timer «kofta» (after s5, s6): Place the meatball skewers on the grill or grill pan and cook for about 10–12 minutes, turning them occasionally to ensure even cooking. The meatballs should be browned and cooked through.
- **s8** [Grill] active (after s7): Once cooked, remove the meatball skewers from the grill or grill pan and transfer them to a serving platter.
- **s9** [Skewers] active (after s8): Serve the kofta hot, garnished with fresh parsley or cilantro. They can be enjoyed on their own as a main course or used in sandwiches, wraps, or other dishes.

### Check
- AI unsure: {"stepId":"s4","field":"duration","note":"preheat time estimated"}
- AI unsure: {"stepId":"s7","field":"attention","note":"runs on its own between turns"}
- normalize: partialProduct (i1) — ground beef or lamb
- normalize: partialProduct (i2) — small onion, finely chopped
- normalize: partialProduct (i3) — garlic cloves, minced
- normalize: partialProduct (i4) — fresh parsley, finely chopped
- normalize: partialProduct (i5) — fresh cilantro, finely chopped
- normalize: noAmount (i11) — Olive oil, for brushing
- normalize: partialProduct (i11) — Olive oil, for brushing
- normalize: servingsMissing
- decompose: servingsEstimated — 4

## Aubergine and Onion Vegetable Pie

id `964c8490-4f98-5b90-a3f6-2a182a1b3346` · [Cookbook:Aubergine and Onion Vegetable Pie](https://en.wikibooks.org/wiki/Cookbook%3AAubergine_and_Onion_Vegetable_Pie) · 4 servings

### Ingredients
- **i1** 250 g flour → flour  
  source: 250 g (1 cup) flour
- **i2** 100 g medium-soft butter (leave it out for a half-hour before making the crust) → butter  
  source: 100 g (0.4 cups) medium-soft butter (leave it out for a half-hour before making the crust)
- **i3** 1 pcs egg → egg  
  source: 1 egg
- **i4** toTaste Lukewarm water → (not in catalogue)  
  source: Lukewarm water
- **i5** 1 pinch salt → salt  
  source: 1 pinch of salt
- **i6** 1 pcs aubergines (eggplants) → eggplant  
  source: 1–2 aubergines (eggplants)
- **i7** 1 pcs onions → onion  
  source: 1–2 onions
- **i8** 4 pcs tomatoes → tomato  
  source: 4 tomatoes
- **i9** 150 g mushrooms → champignons  
  source: 150 g (0.6 cups) of mushrooms
- **i10** toTaste Grated cheese → grated-cheese  
  source: Grated cheese
- **i11** toTaste Milk → milk  
  source: Milk
- **i12** 1 pcs egg yolk → egg  
  source: 1 egg yolk
- **i13** toTaste Fresh cream → cream  
  source: Fresh cream

### Steps
- **s0** [Oven] passive · 10 min · timer «oven»: Preheat the oven to medium.
- **s1** [Bowl] active: Add the flour to a large bowl.
- **s2** [Bowl] active (after s1): Add the butter, and rub it into the dough with your fingers until the pastry is nearly consistent in texture.
- **s3** [Bowl] active (after s2): Add the egg, then some water bit by bit while working the pastry with your hands until it becomes soft and smooth. It should not be sticky, and it should look shiny and medium-yellow.
- **s4** [Board] active: Cut the vegetables into thin slices.
- **s5** [Pan] active (after s4): Brown the vegetables in oil or butter or steam them, starting with the onions and aubergines (eggplant), then the mushrooms. Keep the tomatoes raw.
- **s6** [Board] active (after s3): Roll the dough out about ⅛–¼ inch thick.
- **s7** [Board] active (after s6): Butter a pie pan and fit the dough into the pan. Prick the dough all over with a fork, and line it with some aluminum foil in a curved shape.
- **s8** [Oven] passive · 10 min · timer «crust» (after s7, s0): Pre-bake the crust for about 10 minutes in a medium oven.
- **s9** [Board] active (after s8, s5): Take the crust out of the oven, and arrange the vegetables over the crust in whatever arrangement pleases you.
- **s10** [Small bowl] active: In a bowl, mix the egg yolk with some milk and a bit of fresh cream.
- **s10b** [Board] active (after s9, s10): Pour the mixture on top of the vegetables.
- **s11** [Board] active (after s10b): Cover with grated cheese.
- **s12** [Oven] passive · 15 min · timer «pie» (after s11): Bake for 15–20 minutes in a medium oven.

### Check
- AI unsure: {"stepId":"s0","field":"duration","note":"preheat step added, time estimated; «medium oven» taken as about 180 °C"}
- AI unsure: {"stepId":"s8","field":"process","note":"«medium oven» taken as about 180 °C"}
- normalize: partialProduct (i2) — medium-soft butter (leave it out for a half-hour before making the crust)
- normalize: noAmount (i4) — Lukewarm water
- normalize: range (i6) — 1–2 aubergines (eggplants)
- normalize: range (i7) — 1–2 onions
- normalize: noAmount (i10) — Grated cheese
- normalize: noAmount (i11) — Milk
- normalize: noAmount (i13) — Fresh cream

## Chinesisches Pak-Choi-Gemüse mit Austernpilzen

id `ceadffcb-74b7-5781-9bbe-95d63abc4f36` · [Chinesisches Pak-Choi-Gemüse mit Austernpilzen](https://www.kochwiki.org/wiki/Chinesisches_Pak-Choi-Gem%C3%BCse_mit_Austernpilzen) · 4 servings

### Ingredients
- **i1** 12 pcs mittelgroße Pak-Choi → bok-choy  
  source: 12 Stk. mittelgroße Pak-Choi
- **i2** 500 g frische Austernpilze → oyster-mushrooms  
  source: 500 g frische Austernpilze
- **i3** 200 g frischen Fenchel → fennel  
  source: 200 g frischen Fenchel
- **i4** 30 g Ingwer → ginger  
  source: 30 g Ingwer
- **i5** 5 pcs frisch Knoblauchzehen → garlic  
  source: 5 frisch Knoblauchzehen
- **i6** 2 tbsp gutes Sonnenblumenöl → sunflower-oil  
  source: 2 EL gutes Sonnenblumenöl
- **i7** toTaste Zitronensaft von 1 unbehandelten Bio-Zitronen → lemon-juice  
  source: Zitronensaft von 1 unbehandelten Bio-Zitronen
- **i8** 300 ml guten, selber gemachte Fischfond, Rinderbratenfond, Kalbsfond, Gemüsebrühe oder ein Brühwürfel und Wasser → stock  
  source: 300 ml guten, selber gemachte Fischfond, Rinderbratenfond, Kalbsfond, Gemüsebrühe oder ein Brühwürfel und Wasser
- **i9** toTaste Sojasauce → soy-sauce  
  source: Sojasauce
- **i10** 1 pcs rote Chilischote → chili  
  source: 1 rote Chilischote
- **i11** 4 tbsp gutes, kalt gepresstes Sesamöl → sesame-oil  
  source: 4 EL gutes, kalt gepresstes Sesamöl
- **i12** toTaste frisch gemahlener Pfeffer aus der Mühle → black-pepper  
  source: frisch gemahlener Pfeffer aus der Mühle
- **i13** toTaste Salz → salt  
  source: Salz

### Steps
- **s1** [Brett] active: Die Zitronen auf der Arbeitsfläche wälzen (so brechen die Poren auf und es lässt sich mehr Saft gewinnen) und auspressen.
- **s2** [Brett] active: Den Ingwer schälen und in Scheiben schneiden.
- **s3** [Brett] active: Die Austernpilze putzen und beiseite stellen.
- **s4** [Brett] active: Den Fenchel waschen und in sehr dünne Scheiben schneiden.
- **s5** [Brett] active: Den Knoblauch pellen und in hauchdünne Scheiben schneiden.
- **s6** [Brett] active: Die Chilischote halbieren, das Kerngehäuse entfernen und in sehr feine Streifen schneiden.
- **s7** [Brett] active: Den Pak-Choi waschen und gut trocken schütteln.
- **s8** [Wok] active (after s4): Das Sonnenblumenöl im Wok erhitzen, den Fenchel zugeben und kräftig goldbraun anbraten.
- **s9** [Wok] active (after s8, s3, s5): Dann die Austernpilze sowie den Knoblauch zugeben und unter Pfannenrühren kurz rösten.
- **s10** [Wok] active (after s9, s7): Den Pak-Choi darauf legen und mit Sojasauce würzen.
- **s11** [Wok] active (after s10): Mit dem Fond ablöschen.
- **s12** [Wok] passive · 5 min · timer «Gemüse» (after s11): Das Gemüse zugedeckt für etwa 5 Minuten bissfest schmoren.
- **s13** [Wok] active (after s12): Den Pak-Choi aus der Pfanne nehmen und warm halten.
- **s14** [Wok] active (after s13, s1): Das restliche Gemüse sowie die entstandene Sauce nochmals mit Sojasauce, Zitronensaft sowie Pfeffer abschmecken.
- **s15** [Wok] active (after s14): Auf vorgewärmte Teller verteilen.
- **s16** [Wok] active (after s15, s6): Je 3 Stück Pak-Choi darauf anrichten, mit den Chilifäden bestreuen, mit etwas Sesamöl beträufeln und mit Beilage nach Wahl sofort noch heiß servieren.

### Check
- normalize: partialProduct (i1) — mittelgroße Pak-Choi
- normalize: partialProduct (i2) — frische Austernpilze
- normalize: partialProduct (i3) — frischen Fenchel
- normalize: partialProduct (i5) — frisch Knoblauchzehen
- normalize: partialProduct (i6) — gutes Sonnenblumenöl
- normalize: noAmount (i7) — Zitronensaft von 1 unbehandelten Bio-Zitronen
- normalize: partialProduct (i7) — Zitronensaft von 1 unbehandelten Bio-Zitronen
- normalize: partialProduct (i8) — guten, selber gemachte Fischfond, Rinderbratenfond, Kalbsfond, Gemüsebrühe oder ein Brühwürfel und Wasser
- normalize: noAmount (i9) — Sojasauce
- normalize: partialProduct (i11) — gutes, kalt gepresstes Sesamöl
- normalize: noAmount (i12) — frisch gemahlener Pfeffer aus der Mühle
- normalize: partialProduct (i12) — frisch gemahlener Pfeffer aus der Mühle
- normalize: noAmount (i13) — Salz

## Blueberry Muffin

id `5e83daf2-81f4-5a4a-a654-39e9043c3fd5` · [Cookbook:Blueberry Muffin](https://en.wikibooks.org/wiki/Cookbook%3ABlueberry_Muffin) · 12 servings

### Ingredients
- **i1** 1.75 cup flour → flour  
  source: 1¾ cups (250 g) flour
- **i2** 0.3333333333333333 cup white granulated sugar → sugar  
  source: ⅓ cup (65 g) white granulated sugar
- **i3** 2 tsp baking powder → baking-powder  
  source: 2 teaspoons baking powder
- **i4** 0.25 tsp salt → salt  
  source: ¼ teaspoon salt
- **i5** 1 pcs egg, beaten → egg  
  source: 1 egg, beaten
- **i6** 0.75 cup milk → milk  
  source: ¾ cup (180 ml) milk
- **i7** 0.25 cup cooking oil → vegetable-oil  
  source: ¼ cup (60 ml) cooking oil
- **i8** 0.75 cup blueberries, fresh or frozen → blueberries  
  source: ¾ cup (180 ml) blueberries, fresh or frozen

### Steps
- **s1** [Muffin tin] active: Grease muffin cups or line with paper cups; set aside.
- **s2** [Oven] passive · 10 min · timer «oven»: Preheat the oven to 400°F (200°C).
- **s3** [Medium bowl] active: In a medium bowl, combine flour, sugar, baking powder, and salt. Make a well in the center of the mixture and set aside.
- **s4** [Small bowl] active: In a small bowl, combine beaten egg, milk, and oil.
- **s4b** [Medium bowl] active (after s3, s4): Add the egg mixture all at once to the flour mixture. Fold in blueberries and stir just until combined. Do not overstir.
- **s5** [Muffin tin] active (after s1, s4b): Spoon batter into prepared cups, filling each about two-thirds full.
- **s6** [Oven] passive · 18 min · timer «muffins» (after s2, s5): Bake for 18 to 20 minutes or until golden. When a wooden toothpick is inserted near the middle, it should come out clean.
- **s7** [Muffin tin] passive · 5 min · timer «cooling» (after s6): Remove from muffin cups and let cool on a wire rack for 5 minutes.

### Check
- AI unsure: {"stepId":"s2","field":"duration","note":"preheat time estimated"}
- normalize: partialProduct (i5) — egg, beaten
- normalize: partialProduct (i8) — blueberries, fresh or frozen

## Kedgeree (Rice and Smoked Fish)

id `3ed1dfe4-c756-5105-837a-a96e7d2490b4` · [Cookbook:Kedgeree (Rice and Smoked Fish)](https://en.wikibooks.org/wiki/Cookbook%3AKedgeree_(Rice_and_Smoked_Fish)) · 3 servings

### Ingredients
- **i1** 1 cup Basmati or long-grain white rice (see notes) → rice  
  source: 1–2 cups Basmati or long-grain white rice (see notes)
- **i2** 2 cup decent quality low-sodium chicken stock → stock  
  source: 2–4 cups decent quality low-sodium chicken stock
- **i3** 1 pcs bay leaf → bay-leaf  
  source: 1 bay leaf
- **i4** 500 g smoked haddock → smoked-fish  
  source: 500 g (1 lb) smoked haddock
- **i5** 3 pcs medium shallots or 1 medium onion, chopped fairly fine → shallot  
  source: 3 medium shallots or 1 medium onion, chopped fairly fine
- **i6** toTaste Liberal amounts of unsalted butter → butter  
  source: Liberal amounts of unsalted butter
- **i7** toTaste As much garlic as you can handle, minced or put through a garlic press → garlic  
  source: As much garlic as you can handle, minced or put through a garlic press
- **i8** 6 pcs hard boiled eggs, chopped fairly fine → egg  
  source: 6 hard boiled eggs, chopped fairly fine
- **i9** toTaste At least 3 tsp of prepared English mustard (1½ tsp of dry mustard) → mustard  
  source: At least 3 tsp of prepared English mustard (1&frac12; tsp of dry mustard)
- **i10** toTaste Enough finely-chopped parsley or cilantro to add interest and colour → parsley  
  source: Enough finely-chopped parsley or cilantro to add interest and colour
- **i11** toTaste Fresh-ground pepper → black-pepper  
  source: Fresh-ground pepper
- **i12** toTaste Curry powder → curry-powder  
  source: Curry powder (optional)
- **i13** toTaste Heavy cream → cream  
  source: Heavy cream
- **i14** toTaste Salt → salt  
  source: Salt

### Steps
- **s1** [Pot] passive · 20 min · timer «rice»: Cook the rice in one and a half the amount of chicken stock with the bay leaf.
- **s1b** [Pot] active (after s1): When it is done and keeping warm, discard the bay leaf, fluff the rice with chopsticks, and place the raw smoked haddock slab on top.
- **s1c** [Pot] passive · 15 min · timer «haddock» (after s1b): Close the lid and let the haddock steam on warm for 15 minutes.
- **s2** [Board] active (after s1c): Remove the haddock, and flake with forks to get rid of every last trace of bone. Place the haddock back with the rice.
- **s3** [Pan] active: Sauté the shallots in excess butter until light brown.
- **s3b** [Pan] active (after s3): Add the garlic, and cook for 1 minute more, making sure to not brown it.
- **s3c** [Pot] active (after s3b, s2): Transfer mixture to the rice.
- **s4** [Pot] active (after s3c): Add the eggs, mustard, parsley, pepper, curry powder, and enough cream to make everything just slightly creamy. Mix it all up, gently and thoroughly (chopsticks are perfect for this). Season with salt to taste.
- **s5** [Pot] active (after s4): Serve immediately or later—it keeps well.

### Check
- AI unsure: {"stepId":"s1","field":"duration","note":"rice cooking time estimated"}
- normalize: range (i1) — 1–2 cups Basmati or long-grain white rice (see notes)
- normalize: partialProduct (i1) — Basmati or long-grain white rice (see notes)
- normalize: range (i2) — 2–4 cups decent quality low-sodium chicken stock
- normalize: partialProduct (i2) — decent quality low-sodium chicken stock
- normalize: partialProduct (i5) — medium shallots or 1 medium onion, chopped fairly fine
- normalize: noAmount (i6) — Liberal amounts of unsalted butter
- normalize: partialProduct (i6) — Liberal amounts of unsalted butter
- normalize: noAmount (i7) — As much garlic as you can handle, minced or put through a garlic press
- normalize: partialProduct (i7) — As much garlic as you can handle, minced or put through a garlic press
- normalize: partialProduct (i8) — hard boiled eggs, chopped fairly fine
- normalize: noAmount (i9) — At least 3 tsp of prepared English mustard (1&frac12; tsp of dry mustard)
- normalize: partialProduct (i9) — At least 3 tsp of prepared English mustard (1½ tsp of dry mustard)
- normalize: noAmount (i10) — Enough finely-chopped parsley or cilantro to add interest and colour
- normalize: partialProduct (i10) — Enough finely-chopped parsley or cilantro to add interest and colour
- normalize: noAmount (i11) — Fresh-ground pepper
- normalize: partialProduct (i11) — Fresh-ground pepper
- normalize: noAmount (i12) — Curry powder (optional)
- normalize: noAmount (i13) — Heavy cream
- normalize: noAmount (i14) — Salt

## Erbsen und Möhren

id `e239f4c1-5d14-5da2-95a8-830ad0627543` · [Erbsen und Möhren](https://www.kochwiki.org/wiki/Erbsen_und_M%C3%B6hren) · 4 servings

### Ingredients
- **i1** 500 g tiefgekühlte Erbsen → peas  
  source: 500 g tiefgekühlte Erbsen
- **i2** 500 g frische Möhren → carrot  
  source: 500 g frische Möhren
- **i3** toTaste Gemüse- oder eine Würfelbrühe → stock  
  source: Gemüse- oder eine Würfelbrühe
- **i4** toTaste Mehlbutter (je 1 EL zimmerwarme Butter und Weizenmehl (Type 405)) → (not in catalogue)  
  source: Mehlbutter (je 1 EL zimmerwarme Butter und Weizenmehl (Type 405))
- **i5** 0.5 pcs Bund glatte Petersilie → parsley  
  source: 1/2 Bund glatte Petersilie
- **i6** 1 pinch Zucker → sugar  
  source: 1 Prise Zucker
- **i7** toTaste frisch gemahlener Pfeffer → black-pepper  
  source: frisch gemahlener Pfeffer
- **i8** toTaste Salz → salt  
  source: Salz

### Steps
- **s1** [Topf] passive · 5 min · timer «Brühe»: Die Gemüsebrühe zum Kochen bringen.
- **s2** [Brett] active: Die Karotten schälen und in Scheiben schneiden.
- **s2b** [Topf] passive · 10 min · timer «Karotten» (after s1, s2): Die Karotten 10 Minuten in der Brühe garen lassen (soviel Brühe in den Topf geben, bis die Karotten bedeckt sind).
- **s3** [Topf] passive · 4 min · timer «Erbsen» (after s2b): Die Erbsen zugeben und nochmals 4 Minuten kochen lassen.
- **s4** [Topf] active (after s3): Eine Prise Zucker zugeben, alles einmal aufwallen lassen, mit der Mehlbutter binden.
- **s5** [Topf] active (after s4): Mit Salz und Pfeffer abschmecken.
- **s6** [Brett] active: Die Petersilie fein wiegen.
- **s6b** [Topf] active (after s5, s6): Fein gewiegte Petersilie zufügen und heiß servieren.

### Check
- AI unsure: {"stepId":"s1","field":"duration","note":"Zeit zum Aufkochen geschätzt"}
- normalize: partialProduct (i2) — frische Möhren
- normalize: noAmount (i3) — Gemüse- oder eine Würfelbrühe
- normalize: partialProduct (i3) — Gemüse- oder eine Würfelbrühe
- normalize: noAmount (i4) — Mehlbutter (je 1 EL zimmerwarme Butter und Weizenmehl (Type 405))
- normalize: partialProduct (i5) — Bund glatte Petersilie
- normalize: noAmount (i7) — frisch gemahlener Pfeffer
- normalize: partialProduct (i7) — frisch gemahlener Pfeffer
- normalize: noAmount (i8) — Salz

## Shakshouka

id `41f5e463-3795-5799-bcb0-b8970dfaa41c` · [Shakshouka](https://www.kochwiki.org/wiki/Shakshouka) · 2 servings

### Ingredients
- **i1** 2 pcs kleine Zwiebeln → onion  
  source: 2 kleine Zwiebeln
- **i2** 1 tsp Kreuzkümmel → cumin  
  source: 1 TL Kreuzkümmel
- **i3** 2 pcs Paprikaschoten → bell-pepper  
  source: 2–3 Paprikaschoten
- **i4** 1 tsp Zucker → sugar  
  source: 1 TL Zucker
- **i5** 2 pcs Lorbeerblätter → bay-leaf  
  source: 2 Lorbeerblätter
- **i6** 1 tsp Oregano → oregano  
  source: 1 TL Oregano
- **i7** 2 pcs Chorizo → chorizo  
  source: 2 Chorizo (optional)
- **i8** 1 pcs Dose geschälte Tomaten → canned-tomatoes  
  source: 1 Dose geschälte Tomaten
- **i9** 0.5 pcs Chilischote → chili  
  source: 1/2 Chilischote
- **i10** 2 pcs Eier → egg  
  source: 2 Eier
- **i11** 1 tsp Petersilie → parsley  
  source: 1–2 TL Petersilie
- **i12** toTaste Olivenöl → olive-oil  
  source: Olivenöl
- **i13** toTaste Salz und Pfeffer → salt  
  source: Salz und Pfeffer

### Steps
- **s1** [Brett] active: Das Gemüse waschen und, falls nötig, pellen. Paprika und Chili entkernen.
- **s2** [Brett] active (after s1): Die Zwiebeln und Paprika in Streifen schneiden, Petersilie und Oregano hacken.
- **s3** [Pfanne] active (after s2): Die Zwiebeln mit dem Kreuzkümmel im Olivenöl glasig dünsten.
- **s4** [Pfanne] passive · 10 min · timer «Paprika» (after s3): Die Paprika dazugeben und unter häufigem Rühren etwa 10 Minuten braten, bis sie etwas Farbe annehmen.
- **s5** [Pfanne] active (after s4): Zucker, Lorbeerblätter und Oregano dazugeben. Gegebenenfalls auch die Würste.
- **s6** [Pfanne] active (after s5): Mit den Tomaten ablöschen.
- **s7** [Pfanne] active (after s6): Chili, Salz und Pfeffer dazugeben.
- **s8** [Pfanne] passive · 15 min · timer «Sauce» (after s7): Etwa 15 Minuten bei mittlerer Hitze köcheln lassen, bis die Sauce etwas eindickt und die Paprika weich werden.
- **s9** [Pfanne] active (after s8): Die Eier aufschlagen und vorsichtig in die Sauce geben.
- **s10** [Pfanne] passive · 15 min · timer «Eier» (after s9): Weiterköcheln lassen, bis die Eier gar sind – es dauert etwa 15 Minuten.
- **s11** [Pfanne] active (after s10): Mit der Petersilie bestreut servieren.

### Check
- AI unsure: {"stepId":"s4","field":"attention","note":"häufiges Rühren als Erinnerung statt aktiver Schritt"}
- normalize: partialProduct (i1) — kleine Zwiebeln
- normalize: range (i3) — 2–3 Paprikaschoten
- normalize: partialProduct (i8) — Dose geschälte Tomaten
- normalize: range (i11) — 1–2 TL Petersilie
- normalize: noAmount (i12) — Olivenöl
- normalize: noAmount (i13) — Salz und Pfeffer
- normalize: partialProduct (i13) — Salz und Pfeffer

## Creamy Mushroom Pasta

id `d9a794d7-e009-541c-b9fb-d6f35014d1f6` · [Cookbook:Creamy Mushroom Pasta](https://en.wikibooks.org/wiki/Cookbook%3ACreamy_Mushroom_Pasta) · 1 servings

### Ingredients
- **i1** 1 pcs serving uncooked pasta (⅔ cup / 75 g / 2.6 oz) (suggestion: whole wheat linguine) → pasta  
  source: 1 serving uncooked pasta (⅔ cup / 75 g / 2.6 oz) (suggestion: whole wheat linguine)
- **i2** 1 tbsp unsalted butter → butter  
  source: 1 tablespoon unsalted butter
- **i3** 2 pcs garlic cloves, minced → garlic  
  source: 2 garlic cloves, minced
- **i4** 226.8 g white button mushroom, stems removed → champignons  
  source: 8 oz (230 g) white button mushroom, stems removed
- **i5** 2 tbsp dry white wine → white-wine  
  source: 2 tablespoons dry white wine
- **i6** 0.25 cup heavy cream → cream  
  source: ¼ cup (60 ml / 2 oz) heavy cream
- **i7** 0.25 cup low-sodium chicken bone broth → chicken  
  source: ¼ cup (60 ml / 2 oz) low-sodium chicken bone broth
- **i8** toTaste Salt → salt  
  source: Salt to taste
- **i9** 0.25 cup grated parmesan cheese → parmesan  
  source: ¼ cup (30 g / 1.1 oz) grated parmesan cheese
- **i10** toTaste Freshly-ground black pepper → black-pepper  
  source: Freshly-ground black pepper
- **i11** toTaste Chopped fresh parsley for garnishing → parsley  
  source: Chopped fresh parsley for garnishing

### Steps
- **s1** [Pot] passive · 10 min · timer «Water»: In a large pot, bring salted water to a boil.
- **s1b** [Pot] passive · 8 min · timer «Pasta» (after s1): Cook pasta in the salted boiling water for 8–9 minutes or according to the package directions until al dente.
- **s1c** [Pot] active (after s1b): Drain the pasta.
- **s2** [Pan] active: In a large skillet, melt butter over medium-high heat. Stir in minced garlic and let it cook for about 30 seconds until fragrant.
- **s3** [Pan] passive · 3 min · timer «Mushrooms» (after s2): Place mushrooms in the skillet, cup side up. Cook for 3–5 minutes or until mushrooms start shrinking, moving the mushrooms around with a spatula occasionally.
- **s4** [Pan] passive · 3 min · timer «Wine» (after s3): Add white wine; continue cooking to let the wine and mushroom juice evaporate (about 3 minutes).
- **s5** [Pan] passive · 5 min · timer «Sauce» (after s4): Pour heavy cream and chicken bone broth into the skillet, and add a generous pinch of salt. Switch to medium heat and cook until the cooking liquid is slightly thickened, flipping the mushrooms a couple times.
- **s6** [Pan] active (after s5): Sprinkle Parmesan cheese over the mushrooms and gently stir until the cheese is melted. Taste and add more salt if desired.
- **s7** [Pan] active (after s6, s1c): Toss the cooked pasta into the skillet. Combine well with the mushroom mixture, then transfer to a serving plate.
- **s8** [Pan] active (after s7): Sprinkle with freshly ground black pepper and garnish with chopped parsley. Add more grated Parmesan cheese if desired. Enjoy!

### Check
- AI unsure: {"stepId":"s1","field":"duration","note":"time estimated"}
- AI unsure: {"stepId":"s5","field":"duration","note":"time estimated («until slightly thickened»)"}
- normalize: partialProduct (i1) — serving uncooked pasta (⅔ cup / 75 g / 2.6 oz) (suggestion: whole wheat linguine)
- normalize: partialProduct (i3) — garlic cloves, minced
- normalize: converted (i4) — 8 oz (230 g) white button mushroom, stems removed
- normalize: partialProduct (i4) — white button mushroom, stems removed
- normalize: partialProduct (i7) — low-sodium chicken bone broth
- normalize: partialProduct (i9) — grated parmesan cheese
- normalize: noAmount (i10) — Freshly-ground black pepper
- normalize: noAmount (i11) — Chopped fresh parsley for garnishing
- normalize: partialProduct (i11) — Chopped fresh parsley for garnishing

## Apple Cake

id `bc90c578-3c6f-58a6-a799-bccdc61fbb0f` · [Cookbook:Apple Cake](https://en.wikibooks.org/wiki/Cookbook%3AApple_Cake) · 6 servings

### Ingredients
- **i1** 0.5 cup butter → butter  
  source: ½ cup (118 ml / 108 g) butter
- **i2** 1 cup white granulated sugar → sugar  
  source: 1 cup (237 ml / 225 g) white granulated sugar
- **i3** 2 pcs eggs → egg  
  source: 2 eggs
- **i4** 1 cup white all-purpose flour → flour  
  source: 1 cup (110 g) white all-purpose flour
- **i5** 1 tsp baking soda → baking-soda  
  source: 1 teaspoon baking soda
- **i6** 1 tsp ground cinnamon → cinnamon  
  source: 1 teaspoon ground cinnamon
- **i7** 0.5 tsp ground nutmeg → nutmeg  
  source: ½ teaspoon ground nutmeg
- **i8** toTaste Add 2 cups (½ lb / 227 g) chopped apples → apple  
  source: Add 2 cups (½ lb / 227 g) chopped apples
- **i9** toTaste Whipped cream → cream  
  source: Whipped cream

### Steps
- **s0** [Oven] passive · 10 min · timer «oven»: Preheat the oven to 350 °F (177 °C, gas mark 4).
- **s1** [Bowl] active: Cream together butter and sugar until fluffy.
- **s2** [Bowl] active (after s1): Beat in the eggs.
- **s3** [Bowl] active (after s2): Sift together the flour, baking soda, cinnamon, nutmeg. Mix into the batter until just incorporated.
- **s4** [Bowl] active (after s3): Fold in the apples.
- **s5** [Cake pan] active (after s4): Transfer the batter to a greased and lined cake pan.
- **s6** [Oven] passive · 45 min · timer «Cake» (after s0, s5): Bake at 350 °F (177 °C, gas mark 4) for 45 minutes.
- **s7** [Cake pan] active (after s6): Serve warm with whipped cream.

### Check
- AI unsure: {"stepId":"s0","field":"duration","note":"preheat step added from the baking temperature; time estimated"}
- normalize: noAmount (i8) — Add 2 cups (½ lb / 227 g) chopped apples
- normalize: partialProduct (i8) — Add 2 cups (½ lb / 227 g) chopped apples
- normalize: noAmount (i9) — Whipped cream
- normalize: partialProduct (i9) — Whipped cream

## Coronation Chicken

id `b733cff0-a5a7-5d31-81b0-a1217e0e9791` · [Cookbook:Coronation Chicken](https://en.wikibooks.org/wiki/Cookbook%3ACoronation_Chicken) · 8 servings

### Ingredients
- **i1** 1 pcs chicken, poached (or other cooked chicken) → chicken  
  source: 1 ea. (2.3 kg / 5 lb) chicken, poached (or other cooked chicken)
- **i2** 1 tbsp vegetable oil → vegetable-oil  
  source: 1 tbsp vegetable oil
- **i3** 1 pcs small onion, finely chopped → onion  
  source: 1 small onion, finely chopped
- **i4** 1 tbsp curry paste → curry-paste  
  source: 1 tbsp curry paste
- **i5** 1 tbsp tomato purée → passata  
  source: 1 tbsp tomato purée
- **i6** 100 ml red wine → red-wine  
  source: 100 ml red wine
- **i7** 1 pcs bay leaf → bay-leaf  
  source: 1 bay leaf
- **i8** 0.5 pcs lemon, juiced → lemon  
  source: ½ ea. lemon, juiced
- **i9** 4 pcs apricot halves, finely chopped → apricot  
  source: 4 apricot halves, finely chopped
- **i10** 300 ml (½ pint) mayonnaise → mayonnaise  
  source: 300 ml (½ pint) mayonnaise
- **i11** 100 ml whipping cream → cream  
  source: 100 ml (4 fl oz) whipping cream
- **i12** toTaste Salt → salt  
  source: Salt
- **i13** toTaste Pepper → black-pepper  
  source: Pepper
- **i14** toTaste Watercress to garnish → watercress  
  source: Watercress to garnish

### Steps
- **s1** [Board] active: Skin the chicken if needed, and cut it into small pieces. Traditionally the chicken is cooked whole in advance, but alternatively you can use raw chicken and grill the chicken pieces at this point.
- **s2** [Pot] active: In a small saucepan, warm a small amount of vegetable oil.
- **s3** [Pot] active (after s2): Add the onion to the pan and cook gently until soft (about 3 minutes).
- **s4** [Pot] active (after s3): Add the curry paste, tomato puree, wine, bay leaf and lemon juice.
- **s4b** [Pot] passive · 10 min · timer «sauce» (after s4): Simmer uncovered for about 10 minutes until well-reduced.
- **s4c** [Pot] passive · 30 min · timer «cooling» (after s4b): Strain and leave to cool.
- **s5** [Blender] active: Purée the chopped apricots in a blender or processor.
- **s5b** [Bowl] active (after s4c, s5): Beat the cooled sauce into the mayonnaise with the apricot purée.
- **s6** [Bowl] active (after s5b): Whip the cream to stiff peaks, and fold into the mixture.
- **s7** [Bowl] active (after s6): Season with salt and pepper, and a little lemon juice if necessary.
- **s8** [Bowl] active (after s7, s1): Fold in the chicken pieces, garnish with watercress, and serve.

### Check
- AI unsure: {"stepId":"s4c","field":"duration","note":"cooling time estimated"}
- normalize: partialProduct (i1) — chicken, poached (or other cooked chicken)
- normalize: partialProduct (i3) — small onion, finely chopped
- normalize: partialProduct (i8) — lemon, juiced
- normalize: partialProduct (i9) — apricot halves, finely chopped
- normalize: noAmount (i12) — Salt
- normalize: noAmount (i13) — Pepper
- normalize: noAmount (i14) — Watercress to garnish
- normalize: partialProduct (i14) — Watercress to garnish

## Chapati

id `8076159d-2541-5263-9381-fb50a414cd05` · [Cookbook:Chapati](https://en.wikibooks.org/wiki/Cookbook%3AChapati) · 8 servings

### Ingredients
- **i1** 3 cup whole wheat flour → wholewheat-flour  
  source: 3 cups whole wheat flour
- **i2** toTaste Salt  (about 1 teaspoon) → salt  
  source: Salt to taste (about 1 teaspoon)
- **i3** toTaste Warm water as required (about 1 ½ cups) → (not in catalogue)  
  source: Warm water as required (about 1 ½ cups)
- **i4** toTaste Ghee (clarified butter; optional) → ghee  
  source: Ghee (clarified butter; optional)

### Steps
- **s1** [Bowl] active: Knead together the flour and water, starting with only a slight dribble of water and adding more as you go until the dough becomes smooth but not too sticky.
- **s2** [Bowl] passive · 5 min · timer «dough» (after s1): Cover the dough and let it rest for at least 5 minutes.
- **s3** [Board] active (after s2): Divide the dough into balls and roll out into disks, slightly thicker than denim material; sprinkle with flour as you roll.
- **s4** [Pan] active (after s2): Place a non-oiled pan over moderately high heat and test its surface temperature by holding your hand over it.
- **s5** [Pan] active (after s3, s4): When very hot, put a chapati on the pan and press it flat with a spatula or dry cloth to make it rise up.
- **s6** [Pan] active (after s5): Flip and repeat so it becomes lightly browned on both sides.
- **s7** [Pan] active (after s6): If desired, brush with ghee.

### Check
- AI unsure: {"stepId":"s4","field":"dependsOn","note":"pan heated while rolling out, timing guessed"}
- normalize: noAmount (i3) — Warm water as required (about 1 ½ cups)
- normalize: noAmount (i4) — Ghee (clarified butter; optional)

## Spaghetti alla carbonara

id `44db4b82-26ba-5375-9fec-b554600f52df` · [Spaghetti alla carbonara](https://www.kochwiki.org/wiki/Spaghetti_alla_carbonara) · 4 servings

### Ingredients
- **i1** 400 g Spaghetti (Trockenware) → spaghetti  
  source: 400 g Spaghetti (Trockenware)
- **i2** 4 pcs sehr frische Eigelb (Klasse "Medium") → egg  
  source: 4 sehr frische Eigelb (Klasse "Medium")
- **i3** 100 g Guanciale, Pancetta oder Räucherspeck → bacon  
  source: 100–150 g Guanciale, Pancetta oder Räucherspeck
- **i4** 50 g frisch geriebener Parmesan, Pecorino oder Sbrinz → parmesan  
  source: 50 g frisch geriebener Parmesan, Pecorino oder Sbrinz
- **i5** toTaste Salz → salt  
  source: Salz
- **i6** toTaste Frisch gemahlener schwarzer Pfeffer → black-pepper  
  source: Frisch gemahlener schwarzer Pfeffer

### Steps
- **s1** [Topf] passive · 10 min · timer «Wasser»: Ausreichend Salzwasser zum Kochen bringen (je 100 g getrockneten Nudeln 1 l Wasser verwenden, 8 g Salz zugeben und brodelnd aufkochen lassen).
- **s2** [Topf] passive · 9 min · timer «Spaghetti» (after s1): Die Spaghetti zugeben und nach Packungsanleitung im Salzwasser al dente kochen (siehe auch Kochen von Pasta).
- **s3** [Brett] active: Den Pancetta bzw. den Bacon in Streifen oder den Speck in Würfel schneiden.
- **s4** [Schüssel] active: Den Parmesan fein reiben und in eine Schüssel geben.
- **s5** [Schüssel] active: Die Eier einzeln aufschlagen und in Eiklar und Eigelb trennen.
- **s6** [Schüssel] active (after s4, s5): Das Eigelb zum Käse geben und mit dem Schneebesen glatt verrühren (Das Eiklar anderweitig, etwa für Baiser verwenden).
- **s7** [Schüssel] active (after s6): Die Eigelb-Käse-Mischung sparsam mit Salz, aber großzügig mit Pfeffer würzen.
- **s8** [Schüssel] active (after s7): Mit dem Salz vorsichtig umgehen, da die Pancetta bzw. der Speck und der Parmesan hin und wieder sehr salzig sein kann, am besten den Speck vorher probieren.
- **s9** [Pfanne] active (after s3): Die Pancetta in der Pfanne auslassen und langsam goldbraun braten.
- **s10** [Topf] active (after s2): Die gegarten Nudeln in einem Sieb abgießen und etwas Nudelwasser in einer Schüssel auffangen.
- **s11** [Topf] active (after s10): Die Pasta kurz abtropfen lassen und in eine Servierschüssel geben.
- **s12** [Topf] active (after s11, s8): Sofort die Eigelb-Parmesan-Masse unter die noch sehr heißen Spaghetti heben, bis sie leicht stockt. Man kann die Sauce auch noch in der heißen Pfanne unter die Nudeln heben. Die Herdplatte sollte dann rechtzeitig ausgeschaltet werden.
- **s13** [Topf] active (after s12, s9): Den angebratenen Speck über die Nudeln geben, unterrühren und zu Tisch bringen.
- **s14** [Topf] active (after s13): Die Spaghetti alla carbonara portionsweise auf vorgewärmten Tellern anrichten.
- **s15** [Topf] active (after s14): Das Gericht eventuell mit wenig frischer glatter Petersilie garnieren und sofort noch heiß servieren.
- **s16** [Schüssel] active (after s14): Salz und Pfeffer zum Nachwürzen bereitstellen.

### Check
- AI unsure: {"stepId":"s1","field":"duration","note":"Zeit zum Aufkochen geschätzt"}
- AI unsure: {"stepId":"s2","field":"duration","note":"Kochzeit geschätzt («nach Packungsanleitung»)"}
- normalize: partialProduct (i2) — sehr frische Eigelb (Klasse "Medium")
- normalize: range (i3) — 100–150 g Guanciale, Pancetta oder Räucherspeck
- normalize: partialProduct (i3) — Guanciale, Pancetta oder Räucherspeck
- normalize: partialProduct (i4) — frisch geriebener Parmesan, Pecorino oder Sbrinz
- normalize: noAmount (i5) — Salz
- normalize: noAmount (i6) — Frisch gemahlener schwarzer Pfeffer
- normalize: partialProduct (i6) — Frisch gemahlener schwarzer Pfeffer

## Rinderrouladen

id `7811dde6-58a4-5b22-af86-1aad250dcdcf` · [Rinderrouladen](https://www.kochwiki.org/wiki/Rinderrouladen) · 4 servings

### Ingredients
- **i1** 4 pcs Rinderrouladen → beef  
  source: 4–5 Rinderrouladen
- **i2** 8 pcs Scheiben Frühstücksspeck → bacon  
  source: 8–10 Scheiben Frühstücksspeck
- **i3** 2 pcs Zwiebeln → onion  
  source: 2–3 Zwiebeln
- **i4** 1 tbsp scharfer Senf aus Dijon → mustard  
  source: 1–2 EL scharfer Senf aus Dijon
- **i5** 1 tbsp Butter → butter  
  source: 1 EL Butter
- **i6** 2 tbsp Butterschmalz → ghee  
  source: 2 EL Butterschmalz
- **i7** toTaste frisch gemahlener, weißer oder schwarzer Pfeffer → black-pepper  
  source: frisch gemahlener, weißer oder schwarzer Pfeffer
- **i8** toTaste Meersalz oder grobes Salz aus der Mühle → salt  
  source: Meersalz oder grobes Salz aus der Mühle
- **i9** 2 pcs Zwiebeln → onion  
  source: 2–3 Zwiebeln
- **i10** 0.5 pcs Karotte → carrot  
  source: 1/2 Karotte
- **i11** 0.25 pcs Knollensellerie → celeriac  
  source: 1/4 Knollensellerie
- **i12** 1 pcs Knoblauchzehe → garlic  
  source: 1 Knoblauchzehe
- **i13** 1 pcs große Tomate → tomato  
  source: 1 große Tomate
- **i14** 1 tbsp Tomatenmark oder Fertigprodukt aus dem Handel → tomato-paste  
  source: 1 EL Tomatenmark oder Fertigprodukt aus dem Handel
- **i15** 0.4 l Rinderbrühe, Hühnerbrühe, Kalbsbrühe, Gemüsebrühe, Brühe oder Würfelbrühe → stock  
  source: 0,4 l Rinderbrühe, Hühnerbrühe, Kalbsbrühe, Gemüsebrühe, Brühe oder Würfelbrühe
- **i16** 1 pcs Thymianzweiglein → (not in catalogue)  
  source: 1 Thymianzweiglein
- **i17** 1 pcs Lorbeerblatt → bay-leaf  
  source: 1 Lorbeerblatt
- **i18** toTaste frisch gemahlener, weißer oder schwarzer Pfeffer → black-pepper  
  source: frisch gemahlener, weißer oder schwarzer Pfeffer
- **i19** toTaste Meersalz oder grobes Salz aus der Mühle → salt  
  source: Meersalz oder grobes Salz aus der Mühle

### Steps
- **s1** [Brett] active: Die Zwiebeln pellen und mit dem Hobel in Ringe schneiden.
- **s2** [Brett] active: Die Rouladen abwaschen und mit Küchenpapier trocken tupfen.
- **s3** [Brett] active (after s2): Die Rouladen salzen und pfeffern, mit Senf bestreichen und mit zwei Speckscheiben belegen.
- **s4** [Brett] active (after s3, s1): Die Zwiebeln darauf verteilen, die Längsseiten ein wenig über die Füllung klappen, zusammenrollen und mit Rouladennadeln oder Zahnstochern befestigen. Oder mit Küchengarn zusammenbinden. Einfacher ist das Wickeln mit Blumendraht. (Der Draht muss blank sein, nicht ummantelt. Nicht für beschichtetes Kochgeschirr geeignet.)
- **s5** [Brett] active: Die Tomate unter Heißwasser abwaschen und vierteln.
- **s6** [Brett] active: Das Gemüse putzen, schälen und sehr fein würfeln (siehe Brunoisetechnik).
- **s7** [Topf] active (after s4): Das Fett sehr heiß werden lassen, die Rouladen von allen Seiten kräftig anbraten, salzen und pfeffern.
- **s8** [Topf] active (after s7): Die Rouladen aus dem Topf entfernen und den größten Teil des Fettes abgießen.
- **s9** [Topf] active (after s8, s6): Die Gemüsewürfel mit der Butter anbraten, den Inhalt des Topfs mit Tomatenmark tomatisieren und mit der Flüssigkeit ablöschen.
- **s10** [Topf] active (after s9): Den Bratensatz mit einem Holzlöffel vom Pfannenboden loskratzen.
- **s11** [Topf] active (after s10): Die Sauce aufkochen lassen und die Rouladen einlegen.
- **s12** [Topf] active (after s11, s5): Die in Stücke geschnittene Tomate zugeben.
- **s13** [Topf] passive · 110 min · timer «Rouladen» (after s12): Einmal aufwallen lassen, etwa 1 Stunde und 50 min schmoren lassen.
- **s14** [Topf] active (after s13): Die Sauce abschmecken und eventuell nachwürzen.

### Check
- normalize: range (i1) — 4–5 Rinderrouladen
- normalize: range (i2) — 8–10 Scheiben Frühstücksspeck
- normalize: partialProduct (i2) — Scheiben Frühstücksspeck
- normalize: range (i3) — 2–3 Zwiebeln
- normalize: range (i4) — 1–2 EL scharfer Senf aus Dijon
- normalize: partialProduct (i4) — scharfer Senf aus Dijon
- normalize: noAmount (i7) — frisch gemahlener, weißer oder schwarzer Pfeffer
- normalize: partialProduct (i7) — frisch gemahlener, weißer oder schwarzer Pfeffer
- normalize: noAmount (i8) — Meersalz oder grobes Salz aus der Mühle
- normalize: partialProduct (i8) — Meersalz oder grobes Salz aus der Mühle
- normalize: range (i9) — 2–3 Zwiebeln
- normalize: partialProduct (i13) — große Tomate
- normalize: partialProduct (i14) — Tomatenmark oder Fertigprodukt aus dem Handel
- normalize: partialProduct (i15) — Rinderbrühe, Hühnerbrühe, Kalbsbrühe, Gemüsebrühe, Brühe oder Würfelbrühe
- normalize: noAmount (i18) — frisch gemahlener, weißer oder schwarzer Pfeffer
- normalize: partialProduct (i18) — frisch gemahlener, weißer oder schwarzer Pfeffer
- normalize: noAmount (i19) — Meersalz oder grobes Salz aus der Mühle
- normalize: partialProduct (i19) — Meersalz oder grobes Salz aus der Mühle

## Chakalaka (South African Vegetable Stew)

id `1b91f117-83b5-541e-bd4f-9db71f5c7e82` · [Cookbook:Chakalaka (South African Vegetable Stew)](https://en.wikibooks.org/wiki/Cookbook%3AChakalaka_(South_African_Vegetable_Stew)) · 4 servings

### Ingredients
- **i1** 1 tbsp oil, or → vegetable-oil  
  source: 1 tablespoon oil, or as needed
- **i2** 3 pcs medium onions, diced → onion  
  source: 3 medium onions, diced
- **i3** 1 tsp curry powder, or → curry-powder  
  source: 1 teaspoon curry powder, or to taste
- **i4** 1 tsp chile powder → chili-powder  
  source: 1 teaspoon chile powder
- **i5** 2 pcs small Thai green chiles, chopped → chili  
  source: 2 small Thai green chiles, chopped
- **i6** 3 pcs medium carrots, diced → carrot  
  source: 3 medium carrots, diced
- **i7** 3 pcs medium tomatoes, diced → tomato  
  source: 3 medium tomatoes, diced
- **i8** 2 pcs medium green bell peppers, diced → bell-pepper  
  source: 2 medium green bell peppers, diced
- **i9** 0.25 cup water → (not in catalogue)  
  source: ¼ cup water
- **i10** 1 pcs cube vegetable bouillon, crumbled → stock  
  source: 1 cube vegetable bouillon, crumbled
- **i11** toTaste Salt and ground black pepper → black-pepper  
  source: Salt and ground black pepper to taste

### Steps
- **s1** [Pot] active: Heat the oil in a large saucepan over medium heat.
- **s2** [Pot] active (after s1): Add the chopped onions and sauté for 2–3 minutes until softened.
- **s3** [Pot] active (after s2): Stir in the curry powder, chile powder, and chopped chile peppers. Cook for 1 minute until fragrant.
- **s4** [Pot] active (after s3): Add the chopped tomatoes, grated carrots, and diced bell peppers. Stir well.
- **s5** [Pot] active (after s4): Add the crumbled bouillon cube and water.
- **s5b** [Pot] passive · 10 min · timer «chakalaka» (after s5): Cover and simmer for 10–15 minutes until the vegetables are tender.
- **s6** [Pot] passive · 3 min · timer «thicken» (after s5b): Stir in the baked beans and cook for an additional 3–5 minutes, uncovered, until the mixture thickens.
- **s7** [Pot] active (after s6): Taste and adjust seasoning with salt and pepper.

### Check
- normalize: partialProduct (i1) — oil, or
- normalize: partialProduct (i2) — medium onions, diced
- normalize: partialProduct (i3) — curry powder, or
- normalize: partialProduct (i5) — small Thai green chiles, chopped
- normalize: partialProduct (i6) — medium carrots, diced
- normalize: partialProduct (i7) — medium tomatoes, diced
- normalize: partialProduct (i8) — medium green bell peppers, diced
- normalize: partialProduct (i10) — cube vegetable bouillon, crumbled
- normalize: partialProduct (i11) — Salt and ground black pepper

## Pfannenbrot

id `a4fff0e9-0e19-5a82-b3fd-7ce5dae66783` · [Pfannenbrot](https://www.kochwiki.org/wiki/Pfannenbrot) · 2 servings

### Ingredients
- **i1** 100 g Weizenvollkornmehl → wholewheat-flour  
  source: 100 g Weizenvollkornmehl
- **i2** 200 g Weizenmehl (Type 550 oder 405) → flour  
  source: 200 g Weizenmehl (Type 550 oder 405)
- **i3** 170 g Wasser → (not in catalogue)  
  source: 170 g Wasser
- **i4** 1 tsp Backpulver → baking-powder  
  source: 1 TL Backpulver
- **i5** 1 tsp Fenchelsamen → fennel-seeds  
  source: 1 TL Fenchelsamen
- **i6** 4 g Salz → salt  
  source: 4 g Salz

### Steps
- **s1** [Schüssel] active: Die Mehle mit dem Wasser vermischen.
- **s1b** [Schüssel] passive · 5 min · timer «Teig» (after s1): Den Teig kurz beiseite stellen.
- **s2** [Pfanne] active: Die Fenchelsamen in der Pfanne anrösten und mörsern.
- **s3** [Schüssel] active (after s1b, s2): Backpulver, Salz und Fenchelsamen zum Teig geben und alles zehn Minuten zu einem festen Teig kneten. Falls der Teig zu trocken ist, noch einen Esslöffel Wasser dazugeben.
- **s4** [Pfanne] active (after s2, s3): Die beschichtete Pfanne stark erhitzen.
- **s5** [Pfanne] passive · 8 min · timer «Fladen» (after s4): Zwei Fladen aus dem Teig formen und in der Pfanne, möglichst unter einem Deckel, von beiden Seiten etwa vier bis fünf Minuten backen.
- **s6** [Schüssel] active (after s5): Die Brote in einem sauberen Küchenhandtuch warm halten.

### Check
- AI unsure: {"stepId":"s1b","field":"duration","note":"Ruhezeit geschätzt («kurz»)"}
- AI unsure: {"stepId":"s5","field":"duration","note":"Zeit für beide Seiten zusammen (2 × 4 Minuten)"}

## Bayerisch Kraut

id `74f5b288-9d28-5e37-98e7-585fe89863ac` · [Bayerisch Kraut](https://www.kochwiki.org/wiki/Bayerisch_Kraut) · 4 servings

### Ingredients
- **i1** 1 kg Weißkraut (der Verfasser verwendete Filderkraut) → cabbage  
  source: 1 kg Weißkraut (der Verfasser verwendete Filderkraut)
- **i2** 150 g durchwachsenen Räucher- oder Speck → bacon  
  source: 150 g durchwachsenen Räucher- oder Speck
- **i3** 1 pcs große Zwiebel → onion  
  source: 1 große Zwiebel
- **i4** 300 ml Rinder-, Gemüse- oder Würfelbrühe → stock  
  source: 300 ml Rinder-, Gemüse- oder Würfelbrühe
- **i5** 1 tbsp Schweineschmalz oder Butterschmalz → lard  
  source: 1 EL Schweineschmalz oder Butterschmalz
- **i6** toTaste ganzer Kümmel → caraway  
  source: ganzer Kümmel
- **i7** 1 tbsp Rotweinessig → vinegar  
  source: 1–3 EL Rotweinessig
- **i8** 0.25 tbsp Zucker → sugar  
  source: 1/4–1 EL Zucker
- **i9** toTaste frisch gemahlener Pfeffer → black-pepper  
  source: frisch gemahlener Pfeffer
- **i10** toTaste Salz → salt  
  source: Salz
- **i11** toTaste Apfelsaft eine Tasse (Nobse nimmt Apfelschorle) → juice  
  source: Apfelsaft eine Tasse (Nobse nimmt Apfelschorle)

### Steps
- **s1** [Kleiner Topf] passive · 3 min · timer «Speck» · photo: Den gewürfelten Speck blanchieren (nur Räucherspeck sollte blanchiert werden).
- **s2** [Brett] active · photo: Vom Kraut die Außenblätter entfernen, den Strunk entfernen, und den Rest fein nudelig schneiden.
- **s3** [Brett] active: Die Zwiebel pellen, halbieren und in Halbringe schneiden.
- **s4** [Großer Topf] active (after s1): Den Speck knusprig ausbraten.
- **s4b** [Großer Topf] active (after s4, s3): Die Zwiebel hinzufügen und leicht Farbe annehmen lassen.
- **s5** [Großer Topf] active (after s4b): Den Zucker über den Topfinhalt streuen, und unter Rühren diesen karamellisieren lassen.
- **s6** [Großer Topf] active · photo (after s5, s2): Das Kraut zufügen, gut durchrühren und mit der Brühe, dem Essig und dem Apfelsaft ablöschen.
- **s7** [Großer Topf] active (after s6): Die Gewürze zufügen.
- **s7b** [Großer Topf] passive · 40 min · timer «Kraut» (after s7): Das Gemüse etwa 40 bis 50 Minuten schmoren lassen.
- **s8** [Großer Topf] active (after s7b): Das Gemüse pikant mit Essig und Pfeffer abschmecken.

### Check
- AI unsure: {"stepId":"s1","field":"duration","note":"Zeit geschätzt"}
- AI unsure: {"stepId":"s1","field":"track","note":"eigener Topf zum Blanchieren angenommen"}
- normalize: partialProduct (i2) — durchwachsenen Räucher- oder Speck
- normalize: partialProduct (i3) — große Zwiebel
- normalize: partialProduct (i4) — Rinder-, Gemüse- oder Würfelbrühe
- normalize: partialProduct (i5) — Schweineschmalz oder Butterschmalz
- normalize: noAmount (i6) — ganzer Kümmel
- normalize: range (i7) — 1–3 EL Rotweinessig
- normalize: range (i8) — 1/4–1 EL Zucker
- normalize: noAmount (i9) — frisch gemahlener Pfeffer
- normalize: partialProduct (i9) — frisch gemahlener Pfeffer
- normalize: noAmount (i10) — Salz
- normalize: noAmount (i11) — Apfelsaft eine Tasse (Nobse nimmt Apfelschorle)
- normalize: partialProduct (i11) — Apfelsaft eine Tasse (Nobse nimmt Apfelschorle)

## Parmigiana di melanzane

id `fcdebbf2-1db9-5fd6-94ba-d72bc7718c49` · [Parmigiana di melanzane](https://www.kochwiki.org/wiki/Parmigiana_di_melanzane) · 4 servings

### Ingredients
- **i1** 3 pcs Knoblauchzehen → garlic  
  source: 3 Knoblauchzehen
- **i2** 1 pcs Chilischote → chili  
  source: 1 Chilischote
- **i3** 2 pcs Dosen stückige Tomaten à 400 g → canned-tomatoes  
  source: 2 Dosen stückige Tomaten à 400 g
- **i4** 5 tbsp Olivenöl → olive-oil  
  source: 5 EL Olivenöl
- **i5** toTaste Salz, Pfeffer → salt  
  source: Salz, Pfeffer
- **i6** 1 kg Auberginen → eggplant  
  source: 1 kg Auberginen
- **i7** 2 pinch Zimt → cinnamon  
  source: 2 Msp. Zimt
- **i8** 250 g Mozzarella → mozzarella  
  source: 250 g Mozzarella
- **i9** 100 g Parmesan en bloc → parmesan  
  source: 100 g Parmesan en bloc
- **i10** 1 pcs Bund Basilikum → basil  
  source: 1 Bund Basilikum
- **i11** 1 tbsp getrocknetes Basilikum → basil  
  source: 1 EL getrocknetes Basilikum

### Steps
- **s1** [Brett] active: Die Knoblauchzehen schälen und fein hacken.
- **s2** [Brett] active: Die Chilischote waschen, (unter fließendem Wasser) halbieren, entkernen und fein würfeln.
- **s3** [Topf] active (after s1, s2): Knoblauch und Chili mit den Tomatenstücken und 2 EL Olivenöl in einen Topf geben und salzen.
- **s4** [Topf] passive · 30 min · timer «Sauce» (after s3): Den Tomaten-Knoblauch-Chili-Mix etwa 30 Min. bei mittlerer Hitze im offenen Topf einkochen und dabei gelegentlich umrühren.
- **s5** [Topf] active (after s4): Mit Salz und ggf. etwas Pfeffer abschmecken.
- **s6** [Ofen] passive · 15 min · timer «Ofen»: Das Backrohr auf 160 °C vorheizen.
- **s7** [Brett] active: Die Auberginen putzen, waschen und längs in etwa 5 mm dicke Scheiben schneiden.
- **s8** [Schüssel] active: 3 EL Olivenöl mit dem Zimt in der kleinen Schüssel verrühren.
- **s9** [Backblech] active (after s7): Die Backbleche mit dem Backpapier auslegen und die Auberginenscheiben darauf legen.
- **s10** [Backblech] active (after s8, s9): Die Scheiben mit der Öl-Zimt-Mischung bepinseln und salzen.
- **s11** [Ofen] passive · 20 min · timer «Auberginen» (after s6, s10): Die Scheiben etwa 20 Min. backen.
- **s12** [Brett] active: Den Parmesan grob reiben/raspeln.
- **s13** [Brett] active: Den Mozzarella in etwa 3 mm dicke Scheiben schneiden.
- **s14** [Brett] active: Das Basilikum-Bund kalt abbrausen, trocken schütteln, entblättern und die Blätter grob hacken.
- **s15** [Ofen] active (after s11): Die Auberginen aus dem Ofen nehmen.
- **s16** [Ofen] passive · 5 min · timer «Ofen» (after s15): Den Ofen auf 175 °C (Umluft 155 °C) stellen.
- **s17** [Auflaufform] active (after s5): Den Boden der Auflaufform(en) dünn mit der Tomatensauce bedecken.
- **s18** [Auflaufform] active (after s17): Dann das Gemüse und den Käse folgendermaßen einschichten:
- **s19** [Auflaufform] active (after s18, s15): Die Hälfte der Auberginen einschichten.
- **s20** [Auflaufform] active (after s19, s13): Darauf die Hälfte des Mozzarellas.
- **s21** [Auflaufform] active (after s20): Darauf die Hälfte der Tomatensauce.
- **s22** [Auflaufform] active (after s21, s12): Darauf die Hälfte des geriebenen Parmesans.
- **s23** [Auflaufform] active (after s22, s14): Darauf 1/2 EL getrockneten und die Hälfte des frischen Basilikums.
- **s24** [Auflaufform] active (after s23): Diesen Vorgang ohne das frische Basilikum wiederholen.
- **s25** [Ofen] passive · 30 min · timer «Melanzane» (after s24, s16): Die Melanzane 30 Min. backen.
- **s26** [Auflaufform] active (after s25): Mit dem restlichen, frischen Basilikum bestreut servieren.

### Check
- AI unsure: {"stepId":"s6","field":"duration","note":"Vorheizzeit geschätzt"}
- AI unsure: {"stepId":"s16","field":"duration","note":"Aufheizzeit geschätzt"}
- normalize: partialProduct (i3) — Dosen stückige Tomaten à 400 g
- normalize: noAmount (i5) — Salz, Pfeffer
- normalize: partialProduct (i5) — Salz, Pfeffer
- normalize: partialProduct (i9) — Parmesan en bloc
- normalize: partialProduct (i10) — Bund Basilikum
- normalize: partialProduct (i11) — getrocknetes Basilikum

## Weimarer Schnippeltopf

id `049500a4-f42d-59e2-b624-5b49ef748302` · [Weimarer Schnippeltopf](https://www.kochwiki.org/wiki/Weimarer_Schnippeltopf) · 8 servings

### Ingredients
- **i1** 1.5 kg gemischtes Gemüse der Saison, z. B. Sellerie, Karotten, Porree, Kohlrabi, Rosenkohl oder grüne Bohnen → green-beans  
  source: 1,5 kg gemischtes Gemüse der Saison, z.&#8239;B. Sellerie, Karotten, Porree, Kohlrabi, Rosenkohl oder grüne Bohnen
- **i2** 50 g Butterschmalz → ghee  
  source: 50 g Butterschmalz
- **i3** 125 g gewürfelter Speck → bacon  
  source: 125 g gewürfelter Speck
- **i4** 300 g geräucherte Würstchen → sausages  
  source: 300 g geräucherte Würstchen
- **i5** 2 pcs Zwiebeln → onion  
  source: 2 Zwiebeln
- **i6** 2 pcs Knoblauchzehen → garlic  
  source: 2 Knoblauchzehen
- **i7** 750 g Kartoffeln → potato  
  source: 750 g Kartoffeln
- **i8** 1.2 l Rinder- oder Gemüsebrühe → vegetable-broth  
  source: 1,2 Liter Rinder- oder Gemüsebrühe
- **i9** toTaste Paprikapulver → paprika  
  source: Paprikapulver
- **i10** toTaste Kümmel → caraway  
  source: Kümmel
- **i11** toTaste Kerbel → chervil  
  source: Kerbel
- **i12** 1 pcs Bund Petersilie → parsley  
  source: 1 Bund Petersilie
- **i13** toTaste frisch gemahlener Pfeffer → black-pepper  
  source: frisch gemahlener Pfeffer
- **i14** toTaste Salz → salt  
  source: Salz

### Steps
- **s1** [Brett] active: Das Gemüse putzen, waschen und in Scheiben bzw. den Porree in Ringe oder dünne Streifen und dann in Würfel schneiden.
- **s2** [Brett] active: Den Knoblauch schälen und fein hacken.
- **s3** [Brett] active: Die Petersilie und den Kerbel waschen, gut trocken schütteln und fein hacken.
- **s4** [Kleiner Topf] passive · 10 min · timer «Brühe»: In einem Topf die Fleischbrühe zum Kochen bringen.
- **s5** [Brett] active: Die Würstchen in 1 bis 2 cm lange Stücke schneiden.
- **s6** [Brett] active: Die Zwiebeln pellen und in feine Ringe schneiden.
- **s7** [Brett] active: Die Kartoffeln schälen und grob würfeln.
- **s8** [Brett] active: Den Kümmel im Mörser fein zerstoßen.
- **s9** [Großer Topf] active: Das Butterschmalz in einem zweiten Topf erhitzen und die Speckwürfel leicht anschwitzen.
- **s10** [Großer Topf] active (after s9, s6, s2): Die Zwiebelringe und den Knoblauch zugeben und andünsten, bis sie glasig werden.
- **s11** [Großer Topf] active (after s10, s1, s8): Das vorbereitete Gemüse schichtweise einlegen und mit Kümmel, Paprikapulver, Salz und Pfeffer würzen.
- **s12** [Großer Topf] active (after s11, s7): Dann die Kartoffeln darüber geben.
- **s13** [Großer Topf] passive · 15 min · timer «Eintopf» (after s12, s4): Mit der erhitzten Fleischbrühe aufgießen und bei mittlerer Hitze für etwa 15 bis 20 Minuten köcheln lassen. Das Gemüse soll bissfest bleiben.
- **s14** [Großer Topf] active (after s13, s5): Am Ende der Garzeit die Würstchenstücke in die Suppe geben, umrühren und nochmals abschmecken.
- **s15** [Großer Topf] active (after s14, s3): Die fertige Suppe in vorgewärmten Suppentellern anrichten und mit gehackter Petersilie und dem frisch gehackten Kerbel bestreut servieren.

### Check
- AI unsure: {"stepId":"s4","field":"duration","note":"Zeit zum Aufkochen geschätzt"}
- normalize: partialProduct (i1) — gemischtes Gemüse der Saison, z. B. Sellerie, Karotten, Porree, Kohlrabi, Rosenkohl oder grüne Bohnen
- normalize: partialProduct (i3) — gewürfelter Speck
- normalize: partialProduct (i4) — geräucherte Würstchen
- normalize: partialProduct (i8) — Rinder- oder Gemüsebrühe
- normalize: noAmount (i9) — Paprikapulver
- normalize: noAmount (i10) — Kümmel
- normalize: noAmount (i11) — Kerbel
- normalize: noAmount (i13) — frisch gemahlener Pfeffer
- normalize: partialProduct (i13) — frisch gemahlener Pfeffer
- normalize: noAmount (i14) — Salz

## Pavlova

id `6f13d425-731c-5524-91ab-420ac5b95fc4` · [Pavlova](https://www.kochwiki.org/wiki/Pavlova) · 6 servings

### Ingredients
- **i1** 200 g Eiweiß → egg  
  source: 200 g Eiweiß
- **i2** 390 g Zucker → sugar  
  source: 390 g Zucker
- **i3** 1 pcs Pck Vanillezucker (Päckcheninhalt 8 g Zucker) → vanilla-sugar  
  source: 1 Pck Vanillezucker (Päckcheninhalt 8 g Zucker)
- **i4** 0.5 pcs Zitrone → lemon  
  source: 1/2 Zitrone
- **i5** 1 tbsp Weizenmehl (Type 405) oder Stärkemehl → flour  
  source: 1 EL Weizenmehl (Type 405) oder Stärkemehl
- **i6** 500 g Früchte (nach Wahll z. B. Kiwis, Mangos, etc.) → (not in catalogue)  
  source: 500–600 g Früchte (nach Wahll z.&#8239;B. Kiwis, Mangos, etc.)
- **i7** toTaste 0, 25 l Schlagsahne → cream  
  source: 0, 25 l Schlagsahne
- **i8** 1 pcs Sahnesteif → (not in catalogue)  
  source: 1 Sahnesteif
- **i9** 110 g Puderzucker → powdered-sugar  
  source: 110 g Puderzucker

### Steps
- **s1** [Schüssel] active: Alle erforderlichen Zutaten genau abwiegen und bereitstellen.
- **s2** [Schüssel] active: Die halbe Zitrone auspressen und durch ein Feinsieb in eine kleine Schüssel abseihen.
- **s3** [Brett] active: Das Backblech mit Backpapier auslegen.
- **s4** [Ofen] passive · 15 min · timer «Ofen»: Das Backrohr auf 120 °C vorheizen (die Temperatur mit einem Backofenthermometer überprüfen).
- **s5** [Topf] passive · 8 min · timer «Wasserbad»: Wasser in einem Topf zum Kochen bringen.
- **s6** [Schüssel] active (after s1, s2): Die abgemessene Menge Eiweiß mit dem Zucker, dem Zitronensaft und dem Vanillezucker in einen Schlagkessel geben.
- **s7** [Topf] active (after s5, s6): Den Schlagkessel in das Wasserbad geben und das Eiweiß mit Hilfe einer Küchenmaschine zu einem festen Eischnee schlagen.
- **s8** [Schüssel] passive · 15 min · timer «Eischnee» (after s7): Sobald der feste Schnee sich warm anfühlt, den Schlagkessel aus dem Wasserbad nehmen und solange den Schnee weiter schlagen, bis dieser vollständig abgekühlt ist (etwa 15 Minuten).
- **s9** [Schüssel] active (after s8): Schließlich das Mehl oder die Stärke vorsichtig unterheben (das Mehl oder die Stärke mit einem Feinsieb über den Schnee gleichmäßig verteilen).
- **s10** [Brett] active (after s3, s9): Die Meringemasse auf dem Backpapier auf einer Höhe von etwa 1,5 cm kreisrund verteilen und mit einer Palette glatt streichen.
- **s11** [Ofen] passive · 120 min · timer «Meringe» (after s4, s10): Das Backblech auf die mittlere Schiene geben und die Meringe 2 Stunden backen (trocknen) lassen (die Meringe darf keine Farbe annehmen).
- **s12** [Brett] passive · 60 min · timer «Meringe» (after s11): Die Meringe nach dem Backvorgang vollständig auskühlen lassen.
- **s13** [Brett] active (after s11): Die Früchte vorbereiten und in Stücke schneiden.
- **s14** [Schüssel] active (after s11): Die Sahne mit dem Puderzucker und Sahnesteif zu einer festen Schlagsahne aufschlagen.
- **s15** [Brett] active (after s12, s13, s14): Die Schlagsahne mit einer Palette gleichmäßig über die Meringe verstreichen und den Kuchen mit Früchten belegen.

### Check
- AI unsure: {"stepId":"s4","field":"duration","note":"Vorheizzeit geschätzt"}
- AI unsure: {"stepId":"s5","field":"duration","note":"Zeit geschätzt"}
- AI unsure: {"stepId":"s8","field":"attention","note":"Die Küchenmaschine schlägt allein weiter"}
- AI unsure: {"stepId":"s12","field":"duration","note":"Zeit geschätzt"}
- AI unsure: {"stepId":"s13","field":"dependsOn","note":"Früchte erst kurz vor dem Belegen schneiden"}
- AI unsure: {"stepId":"s14","field":"dependsOn","note":"Sahne erst kurz vor dem Belegen schlagen"}
- normalize: partialProduct (i3) — Pck Vanillezucker (Päckcheninhalt 8 g Zucker)
- normalize: partialProduct (i5) — Weizenmehl (Type 405) oder Stärkemehl
- normalize: range (i6) — 500–600 g Früchte (nach Wahll z.&#8239;B. Kiwis, Mangos, etc.)
- normalize: noAmount (i7) — 0, 25 l Schlagsahne
- normalize: partialProduct (i7) — 0, 25 l Schlagsahne
