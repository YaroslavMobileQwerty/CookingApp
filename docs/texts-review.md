# Вичитка текстів застосунку

Рішення власника від 07.12.2026: тексти, яких не дали документи, написав агент чотирма мовами. Цей аркуш — для власника й носіїв мов. 07.12.2026 агент вичитав усі рядки застосунку (`src/shared/i18n/locales/{uk,en,de,pt}.json`, 1089 ключів у кожній мові) і системні запити доступу (`assets/locales/*.json`) та виправив очевидні помилки. Що саме змінено, сказано нижче. Таблиці показують тексти, які написав агент (рядки Т28, Т29, Т41, Т52, Т59, Т60, Т64, Т66, Т67, Т68, Т71, Т93, Т120 і тексти F10 в [owner-questions.md](owner-questions.md)), у тому вигляді, який вони мають після вичитки.

## Як користуватися

1. Читай таблицю своєї мови по групах екранів. Колонка «Примітка» каже, що агент змінив і чому. Колонка «Питання» — вибір, який має зробити людина.
2. Пропозицію пиши в рядку таблиці (або окремим списком: ключ — новий текст). Ключі не змінюються, змінюється лише текст.
3. Українська — джерело. Якщо рядок uk стоїть у документах (позначка «Рядок цитують документи»), то змінювати його треба разом із документом у `docs/06-interactions/`.
4. Плейсхолдери `{{…}}` переносяться без змін: застосунок підставляє туди ім'я, число чи час. Рядки з `_*` у ключі — форми множини, через « / »: uk — один / кілька / багато / дріб, en і de — один / багато, pt — один / мільйони / багато.
5. Таблиці охоплюють рядки, яких документи не дали, і ті, які агент змінив або щодо яких є питання. Решту текстів задають документи, тут їх немає.

## Загальні рішення, які варто підтвердити

| # | Що | Як зараз | Питання |
|---|---|---|---|
| 1 | Звертання в uk | Усюди «ти», жодного «ви» (крім «Тепер ви друзі» й «Не бачитимете … одне одного», де йдеться про двох людей) | — |
| 2 | Рід в uk | Агент прибрав чоловічий рід там, де рядок не цитують документи («що ти вже зберіг» → «що вже збережено»). У документованих рядках лишився чоловічий рід: «Будь першим», «Запитай першим», «покажи першим» (D-recipe.md), «Написати самому» (E-create.md). У знайомстві A2 лишилось «Запустив таймер — …»: тут це узагальнена форма, вона звучить природно | Переписати нейтрально (варіанти — у таблицях D і E) чи лишити? |
| 3 | Апостроф і лапки в uk | Апостроф `'` (як у документах), лапки «». Виняток — «Вже готуєш “…”»: так рядок записано в D-recipe.md і F-cooking.md | — |
| 4 | Варіант англійської | Було впереміш: favourite, Licence, catalogue, recognise поруч із minimize, recognizing. Агент звів усе до американського правопису: favorite, License, catalog, recognize | Американська чи британська англійська? |
| 5 | «AI» в uk | «Згенерувати з AI», «AI-дій» | «AI» чи «ШІ»? |
| 6 | Гендерні форми в de | Агент прибрав `Freund*innen` і `Erste*r`: в інших рядках de їх не було | Нейтральні форми з зірочкою чи звичайні? |
| 7 | Відсоток | uk/en/pt: «−20%», de: «−20 %»; в uk-підказці галереї — «130 %» | Яке написання для uk? |
| 8 | «Продукт» у підборі | en ingredient, de Zutat, pt ingrediente — як у пошуку C1 і генерації E6 | Згодні? |
| 9 | «Доріжка» | en lane, de Bahn, pt faixa (перемикач на E7 і перевага на пейволі) | Згодні? |
| 10 | Імперські одиниці (Т28) | uk «унц.», «фунт.», «рід. унц.» | Див. таблицю «Імперські одиниці» |

## Що змінено під час вичитки

Змінено рядків: uk — 6, en — 40, de — 46, pt — 32; системні запити доступу — en 1, de 1. Ключі не змінювались, плейсхолдери в усіх мовах збігаються (перевірено скриптом). Рядки, які цитують документи, по суті не змінювались: виправлено лише переклади en/de/pt.

**Типографіка**

- uk: апостроф `’` → `'` («Запам'ятати вибір»), як у решті рядків і в документах.
- en: апостроф `’` → `'` у семи рядках (було впереміш із `'`).
- de: тире «—» → «–» (німецький Gedankenstrich) у шести рядках: постійне сповіщення, «der Timer läuft oben – mach weiter», залежність кроку, помилка розкладки, «Sieht gut aus – speichern». Тире в зразку «Mehl — 200 g» лишилось, бо це формат, який розбирає вставка списком.

**Однакові терміни**

- «Продукт» у підборі C3–C5, C4 і в полі «Додати своє» A3: en product → ingredient, de Produkt → Zutat, pt produto → ingrediente — як уже було в пошуку C1, фільтрах C2 і генерації E6. Так само в системному запиті до камери (en, de).
- «Доріжки» на пейволі: en tracks → lanes, de Spuren → Bahnen, pt trilhas → faixas, як на перемикачі E7.
- «Мультиварка» в en: Slow cooker → Multicooker (A3 і поле «Де» в редакторі), як у шторці підготовки F1.
- «Дописати своє» (D1): у порожньому стані «Переписані» назва кнопки в лапках не збігалася з кнопкою. en «Make it yours» → «Make it mine»; pt «Escrever a minha» → «Fazer do meu jeito»; у de змінено саму кнопку: «Eigene Notizen» → «Eigenes ergänzen».
- de: «Weiß nicht, was ich will» → «Ich weiß nicht, was ich will» (назва функції, як на B1); «Rezept generieren» → «Rezept erstellen» (як на E6); «Ziehen:» → «Verschieben:» (як у редакторі); «Prüf … noch mal» → «Prüfe … noch einmal»; кнопка «Noch mal» → «Erneut versuchen»; «Kochfeld» → «Herdplatte».
- pt: «Etapa» → «Passo» в галереї набору (крок усюди «passo»); «configurações» → «ajustes» і «Configurações» → «Ajustes» (екран налаштувань зветься «Ajustes»); «Voltar a cozinhar» → «Voltar ao preparo», «Encerrar» → «Terminar», «apagada» → «excluída», «O que você precisa» → «Do que você precisa», «nozes» → «castanhas» — як в інших рядках.
- uk: «без маслин» → «без оливок» (у знайомстві — «оливки»); «Нічого не знайшлося» → «Нічого не знайшлось» (як у книзі).

**Приклад має збігатися зі справжнім**

- Зразок сповіщення на праймері A5: en «Time to take off: pasta» → «Time's up: pasta», de «Zeit zum Abnehmen: Nudeln» → «Zeit ist um: Nudeln» — як у справжньому сповіщенні таймера.
- Приклад імперських одиниць в uk: «oz, lb, cups, °F» → «унц., фунт., склянки, °F» — ті підписи, які людина побачить у рецептах.

**Граматика й природність**

- uk: «Умовами і Політикою» → «Умовами й Політикою» (милозвучність); «що ти вже зберіг» → «що вже збережено».
- en: «You can do now» → «Can be done now»; «Cooked most» → «Most cooked»; «Short» → «In short» (у пару до «In detail»); ring-тексти «Time to drain / Time to flip» → «Drain it / Flip it» (як «Take it off»); «Not the author's own» → «Not the author's work»; «What's at home?» → «What do you have at home?»; підказка «Завжди є вдома», порожній стан чернеток і підтвердження видалення рецепта переписано природніше.
- de: «Gerichtart» (такого слова немає) → «Art des Gerichts»; «Tiefkühl» → «Tiefkühlkost»; «ohne Schwein» → «ohne Schweinefleisch»; «Was ist im Haus?» → «Was hast du zu Hause?»; «ziehen lassen» → «lasse ruhen» (решта процесів F10 — у першій особі); «Was steht da, wenn es fertig ist» → «Text, wenn es fertig ist»; крапка з комою в підзаголовку кухонь A3.
- pt: заголовок «Sem» над чипами «sem carne» → «Não quero»; «Sem o que mais» → «O que mais evitar»; «Para um» → «Para uma pessoa»; «Abrir timers» → «Expandir timers» (у пару до «Recolher»).

**Привітання вночі (B1)**

- en «Good night», de «Gute Nacht» — це прощання; pt «Boa madrugada» незвично. Тепер «Good evening», «Guten Abend», «Boa noite». uk «Доброї ночі» не змінював — див. питання в таблиці B1.

**Правопис en** — див. загальне рішення 4.

## Терміни продукту в чотирьох мовах

Як терміни зі словника AGENTS.md звучать у застосунку зараз. Якщо котрийсь переклад не підходить, його треба змінити всюди.

| uk | en | de | pt |
|---|---|---|---|
| Крок | step | Schritt | passo |
| Таймер | timer | Timer | timer |
| Блок таймерів | (немає підпису) | — | — |
| Доріжка | lane | Bahn | faixa |
| Страва | dish | Gericht | prato |
| Сесія готування | cooking (session) | Kochen | preparo |
| Зошит | notebook | Heft | caderno |
| Книга | book | Buch | livro |
| Колекція | collection | Sammlung | coleção |
| Позиція (в списку покупок) | item | Artikel | item |
| Продукт | ingredient (у списку покупок — item) | Zutat (у списку покупок — Artikel) | ingrediente (у списку покупок — item) |
| «Не знаю, що хочу» | Not sure what I want | Ich weiß nicht, was ich will | Não sei o que quero |
| Налаштування | Settings | Einstellungen | Ajustes |

## Тексти агента по екранах

### A · Вхід, системні запити доступу (Т29, Т71)

Перші два рядки — системні запити iOS до камери й галереї (`assets/locales/*.json`, у pt — файл `pt-BR.json`). Далі — причини входу на A4 і рядки знайомства, які я виправив.

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `NSCameraUsageDescription` | Сфотографуй страву або продукти, які є вдома. | Take a photo of your dish or of the ingredients you have at home. | Fotografiere dein Gericht oder die Zutaten, die du zu Hause hast. | Fotografe o seu prato ou os ingredientes que você tem em casa. | en: «products» → «ingredients», однина «Take a photo», як у pt. de: «Lebensmittel» → «Zutaten», як у пошуку й підборі. |  |
| `NSPhotoLibraryUsageDescription` | Обери фото страви, щоб зберегти його разом із рецептом. | Pick a photo of your dish to keep it with the recipe. | Wähle ein Foto deines Gerichts, um es beim Rezept zu speichern. | Escolha uma foto do seu prato para guardá-la junto com a receita. |  |  |
| `entry.tastes.diet.subtitle` | Рецепти, що їм не відповідають, не покажемо. Змінити можна в налаштуваннях. | We won't show recipes that don't fit. You can change this in settings. | Rezepte, die nicht passen, zeigen wir nicht. Ändern kannst du das in den Einstellungen. | Não vamos mostrar receitas que não combinam. Dá para mudar nos ajustes. | pt: «configurações» → «ajustes»: екран налаштувань застосунку в pt зветься «Ajustes». |  |
| `entry.tastes.cuisines.subtitle` | Улюблені кухні піднімемо вище, а те, чого не їси, сховаємо з підбору. | We'll put favorite cuisines first and hide what you don't eat from suggestions. | Lieblingsküchen zeigen wir zuerst; was du nicht isst, blenden wir bei Vorschlägen aus. | As cozinhas favoritas aparecem primeiro, e o que você não come some das sugestões. | en: favourite → favorite (американський правопис). de: крапка з комою замість коми між двома реченнями. |  |
| `entry.tastes.cuisines.favourites` | Улюблені кухні | Favorite cuisines | Lieblingsküchen | Cozinhas favoritas | en: американський правопис. |  |
| `entry.tastes.cuisines.addOwnPlaceholder` | Назва продукту | Ingredient name | Name der Zutat | Nome do ingrediente | en/de/pt: «продукт» → ingredient / Zutat / ingrediente, як у фільтрі «Без…» на C2. |  |
| `entry.tastes.equipment.title` | Що є на кухні? | What's in your kitchen? | Was hast du in der Küche? | O que tem na sua cozinha? |  |  |
| `entry.tastes.equipment.subtitle` | Планувальник не запропонує три каструлі на дві конфорки. | The planner won't suggest three pots for two burners. | Der Planer schlägt keine drei Töpfe für zwei Herdplatten vor. | O planejador não vai sugerir três panelas para duas bocas. | de: «Kochfeld» → «Herdplatte»: так кажуть про конфорку. |  |
| `entry.tastes.equipment.burners` | Конфорки | Burners | Herdplatten | Bocas do fogão | de: «Kochfeld» → «Herdplatte»: так кажуть про конфорку. |  |
| `entry.tastes.equipment.burnersUnit_*` | конфорка / конфорки / конфорок / конфорки | burner / burners | Herdplatte / Herdplatten | boca / bocas / bocas | de: «Kochfeld» → «Herdplatte»: так кажуть про конфорку. |  |
| `entry.tastes.options.olives` | оливки | olives | Oliven | azeitonas |  |  |
| `entry.tastes.options.multicooker` | Мультиварка | Multicooker | Multikocher | Panela elétrica | en: «Slow cooker» — це повільноварка, не мультиварка. Тепер «Multicooker», як у шторці підготовки F1. |  |
| `entry.signIn.body` | Акаунт потрібен, щоб публікувати рецепти, коментувати й додавати друзів. Усе, що вже збережено, залишиться. | You need an account to publish recipes, comment and add friends. Everything you've saved stays. | Ein Konto brauchst du, um Rezepte zu veröffentlichen, zu kommentieren und Freunde hinzuzufügen. Alles Gespeicherte bleibt. | A conta é necessária para publicar receitas, comentar e adicionar amigos. Tudo o que você já salvou continua aqui. | uk: «що ти вже зберіг» → «що вже збережено»: без чоловічого роду. |  |
| `entry.signIn.legalJoin` |  й  |  and  |  und der  |  e a  | uk: « і » → « й » між голосним і приголосним («Умовами й Політикою»). |  |
| `authGate.reasons.photo_post` | Щоб показати фото всім, увійди | Sign in to show your photo to everyone | Melde dich an, um dein Foto allen zu zeigen | Entre para mostrar sua foto para todos |  |  |
| `authGate.reasons.collection_share` | Щоб поділитись колекцією, увійди | Sign in to share a collection | Melde dich an, um eine Sammlung zu teilen | Entre para compartilhar uma coleção |  |  |
| `authGate.reasons.search_friends` | Щоб бачити рецепти друзів, увійди | Sign in to see your friends' recipes | Melde dich an, um die Rezepte deiner Freunde zu sehen | Entre para ver as receitas dos seus amigos |  |  |
| `authGate.reasons.profile` | Щоб мати профіль і друзів, увійди | Sign in to have a profile and friends | Melde dich an, um ein Profil und Freunde zu haben | Entre para ter um perfil e amigos |  |  |
| `authGate.reasons.friend_request` | Щоб додавати друзів, увійди | Sign in to add friends | Melde dich an, um Freunde hinzuzufügen | Entre para adicionar amigos |  |  |
| `authGate.reasons.friend_invite` | Щоб прийняти запрошення в друзі, увійди | Sign in to accept the friend invite | Melde dich an, um die Einladung anzunehmen | Entre para aceitar o convite de amizade |  |  |
| `authGate.reasons.like` | Щоб вподобати, увійди | Sign in to like | Melde dich an, um etwas zu liken | Entre para curtir | (Рядок цитують документи.) | de «um etwas zu liken» — розмовне англіцизм-дієслово. Лишити чи «um „Gefällt mir“ zu sagen»? |

### Імперські одиниці (Т28)

Підписи одиниць у кількостях, коли в налаштуваннях обрано «імперські».

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `units.cup_*` | склянка / склянки / склянок / склянки | cup / cups | Tasse / Tassen | xícara / xícaras / xícaras |  | Склянка = 240 мл (I5). en «cup» і pt «xícara» звичні; de «Tasse» у німецьких рецептах трапляється рідко — варто спитати носія. |
| `units.oz` | унц. | oz | oz | oz |  | Т28: скорочення вигадані. Варіанти: лишити «унц.», «фунт.», «рід. унц.»; прибрати крапку у «фунт» (це ціле слово, не скорочення); або писати латиницею oz, lb, fl oz, як в інших мовах. |
| `units.lb` | фунт. | lb | lb | lb |  | Т28: «фунт.» з крапкою — крапка ставиться лише після скорочення. Лишити «фунт» без крапки? |
| `units.flOz` | рід. унц. | fl oz | fl oz | fl oz |  | Т28: «рід. унц.» — довге й незвичне. Можливо, «унц. (рід.)» або «fl oz». |
| `entry.tastes.units.imperialExamples` | унц., фунт., склянки, °F | oz, lb, cups, °F | oz, lb, cups, °F | oz, lb, cups, °F | uk: «oz, lb, cups» → «унц., фунт., склянки»: приклад має показувати ті підписи, які людина побачить у рецептах (Т28). | Після рішення Т28 цей рядок треба оновити разом із одиницями. |

### B1 · Сьогодні (Т59, Т71, Т92)

Швидкі дії й привітання. Рядки `home.friends.*` прибрано 07.12.2026 разом із розділом «Від друзів».

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `home.greeting.morning` | Доброго ранку | Good morning | Guten Morgen | Bom dia |  |  |
| `home.greeting.day` | Добрий день | Good afternoon | Guten Tag | Boa tarde |  |  |
| `home.greeting.evening` | Добрий вечір | Good evening | Guten Abend | Boa noite |  |  |
| `home.greeting.night` | Доброї ночі | Good evening | Guten Abend | Boa noite | en/de: «Good night» / «Gute Nacht» — це прощання, а не привітання; pt «Boa madrugada» звучить незвично. Вночі тепер вечірнє привітання: «Good evening», «Guten Abend», «Boa noite». | uk «Доброї ночі» теж частіше кажуть на прощання. Лишити чи вночі писати «Добрий вечір»? |

### C1, C2 · Пошук і фільтри (Т67)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `search.placeholder` | Рецепт або продукт | Recipe or ingredient | Rezept oder Zutat | Receita ou ingrediente |  |  |
| `search.clearField` | Очистити поле | Clear field | Feld leeren | Limpar campo |  |  |
| `search.recentTitle` | Останні запити | Recent searches | Letzte Suchen | Buscas recentes |  |  |
| `search.recentRemove` | Прибрати «{{query}}» | Remove “{{query}}” | „{{query}}“ entfernen | Remover “{{query}}” |  |  |
| `search.discoverBanner.title` | Не знаю, що хочу | Not sure what I want | Ich weiß nicht, was ich will | Não sei o que quero | de: «Weiß nicht, was ich will» → «Ich weiß nicht, was ich will», як на B1: це назва функції. (Рядок цитують документи.) |  |
| `search.discoverBanner.hint` | Підберемо рецепт із того, що є вдома | We'll find a recipe from what you have | Wir finden ein Rezept aus dem, was da ist | Achamos uma receita com o que você tem |  |  |
| `search.filtersButton` | Фільтри | Filters | Filter | Filtros |  |  |
| `search.filtersButtonCount` | Фільтри, увімкнено: {{count}} | Filters, {{count}} on | Filter, {{count}} aktiv | Filtros, {{count}} ativos |  |  |
| `search.chip.servings` | на {{count}} | serves {{count}} | für {{count}} | para {{count}} |  |  |
| `search.chip.removeHint` | Прибрати фільтр «{{label}}» | Remove filter “{{label}}” | Filter „{{label}}“ entfernen | Remover filtro “{{label}}” |  |  |
| `search.empty.title` | Нічого не знайшли | Nothing found | Nichts gefunden | Nada encontrado |  |  |
| `search.empty.message` | Спробуй інші слова або зніми фільтри | Try other words or remove filters | Versuch andere Wörter oder entferne Filter | Tente outras palavras ou tire filtros |  |  |
| `search.empty.generate` | Згенерувати рецепт | Generate a recipe | Rezept erstellen | Gerar receita | de: «generieren» → «erstellen», як на E6 і в «Згенерувати з AI». (Рядок цитують документи.) |  |
| `search.error.title` | Не вдалося знайти | Search failed | Suche fehlgeschlagen | A busca falhou |  |  |
| `search.error.message` | Перевір мережу й спробуй ще раз | Check your connection and try again | Prüfe die Verbindung und versuch es noch einmal | Confira a conexão e tente de novo | de: «Prüf … noch mal» → «Prüfe … noch einmal», як в інших помилках. |  |
| `search.error.retry` | Спробувати ще | Try again | Erneut versuchen | Tentar de novo | de: «Noch mal» → «Erneut versuchen», як `common.retry`. (Рядок цитують документи.) |  |
| `search.unsave` | Прибрати зі збережених | Remove from saved | Aus Gespeicherten entfernen | Tirar dos salvos |  |  |
| `search.dishTypes.lunch` | обід | lunch | Mittagessen | almoço |  |  |
| `search.dishTypes.salad` | салат | salad | Salat | salada |  |  |
| `search.dishTypes.side` | гарнір | side | Beilage | acompanhamento |  |  |
| `search.dishTypes.baking` | випічка | baking | Gebäck | forno e confeitaria |  |  |
| `search.sheet.title` | Фільтри | Filters | Filter | Filtros |  |  |
| `search.sheet.scope` | Де шукати | Search in | Suchen in | Buscar em | Додано 07.12.2026: група «Усі / Друзі / Моя книга» в шторці фільтрів. |  |
| `search.sheet.anyTime` | будь-який | any | egal | qualquer |  |  |
| `search.sheet.servings` | Порції | Servings | Portionen | Porções | Додано 07.12.2026: група фільтрів «Порції». |  |
| `search.sheet.difficulty` | Складність | Difficulty | Schwierigkeit | Dificuldade |  |  |
| `search.sheet.cuisine` | Кухня | Cuisine | Küche | Cozinha |  |  |
| `search.sheet.dishType` | Тип страви | Dish type | Art des Gerichts | Tipo de prato | de: «Gerichtart» — такого слова немає; тепер «Art des Gerichts». |  |
| `search.sheet.diet` | Дієта | Diet | Ernährung | Dieta |  |  |
| `search.sheet.equipment` | Обладнання | Equipment | Geräte | Equipamento |  |  |
| `search.sheet.withoutMore` | Без чого ще | Leave out | Was noch weglassen | O que mais evitar | pt: «Sem o que mais» → «O que mais evitar». |  |
| `search.sheet.withoutPlaceholder` | Назва продукту | Ingredient name | Name der Zutat | Nome do ingrediente |  |  |

### C3, C5 · Підбір «Не знаю, що хочу» (Т59)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `discover.steps.1` | Що є вдома? | What do you have at home? | Was hast du zu Hause? | O que tem em casa? | en: «What's at home?» → «What do you have at home?». de: «Was ist im Haus?» → «Was hast du zu Hause?». |  |
| `discover.steps.2` | Чого хочеться? | What are you in the mood for? | Worauf hast du Lust? | Do que você está a fim? |  |  |
| `discover.steps.3` | Скільки часу й на скількох? | How much time, and for how many? | Wie viel Zeit, für wie viele? | Quanto tempo e para quantos? |  |  |
| `discover.products.search` | Знайти продукт | Find an ingredient | Zutat suchen | Buscar ingrediente | en/de/pt: «продукт» у підборі тепер ingredient / Zutat / ingrediente, як уже було в пошуку (C1) і генерації (E6). | Згодні з цим словом у трьох мовах? Українське «продукт» не чіпав. |
| `discover.products.frequent` | Часті | Common | Häufig | Mais usados | (Рядок цитують документи.) | en «Common», pt «Mais usados» — для розділу «Часті» це «що часто обирають». Згодні? |
| `discover.products.none` | Такого продукту поки немає в довіднику | This ingredient isn't in the catalog yet | Diese Zutat ist noch nicht im Katalog | Este ingrediente ainda não está no catálogo | en/de/pt: як вище; en catalogue → catalog. |  |
| `discover.pantry.empty` | Нічого не вибрано | Nothing chosen | Nichts ausgewählt | Nada escolhido |  |  |
| `discover.pantry.hint` | Ці продукти вважаємо наявними: вони не потрапляють у «бракує». | We assume you have these: they never show up as missing. | Diese Zutaten zählen als vorhanden und erscheinen nie als fehlend. | Contamos estes ingredientes como disponíveis: eles nunca aparecem como faltando. | en: «We count these as at home» → «We assume you have these». de/pt: «продукти» як вище. |  |
| `discover.mood.positiveTitle` | Хочеться | In the mood for | Lust auf | Estou a fim de |  |  |
| `discover.mood.negativeTitle` | Не хочеться | Leave out | Lieber nicht | Não quero | pt: «Sem» → «Não quero»: заголовок «Sem» над чипами «sem carne» повторювався. |  |
| `discover.mood.own.label` | Свій варіант | Your own | Eigener Wunsch | Outra opção | Додано 07.12.2026: C3 «Свій варіант». |  |
| `discover.mood.own.placeholder` | Наприклад, десерт | For example, dessert | Zum Beispiel Dessert | Por exemplo, sobremesa |  |  |
| `discover.mood.own.none` | Такого тегу в рецептах немає | No recipe has this tag | Kein Rezept hat dieses Schlagwort | Nenhuma receita tem essa tag |  |  |
| `discover.mood.tags.breakfast` | сніданок | breakfast | Frühstück | café da manhã | Додано 07.12.2026: назви тегів рецептів для «Свого варіанту». |  |
| `discover.mood.tags.lunch` | обід | lunch | Mittagessen | almoço |  |  |
| `discover.mood.tags.dinner` | вечеря | dinner | Abendessen | jantar |  |  |
| `discover.mood.tags.main` | основна страва | main course | Hauptgericht | prato principal |  |  |
| `discover.mood.tags.soup` | суп | soup | Suppe | sopa |  |  |
| `discover.mood.tags.salad` | салат | salad | Salat | salada |  |  |
| `discover.mood.tags.side` | гарнір | side | Beilage | acompanhamento |  |  |
| `discover.mood.tags.snack` | закуска | snack | Snack | petisco |  |  |
| `discover.mood.tags.dessert` | десерт | dessert | Dessert | sobremesa |  |  |
| `discover.mood.tags.baking` | випічка | baking | Gebäck | forno e confeitaria |  |  |
| `discover.mood.tags.bread` | хліб | bread | Brot | pão |  |  |
| `discover.mood.tags.sauce` | соус | sauce | Soße | molho |  |  |
| `discover.mood.tags.festive` | святкове | festive | festlich | festivo |  |  |
| `discover.mood.tags.kids` | для дітей | for kids | für Kinder | para crianças |  |  |
| `discover.mood.tags.vegetarian` | вегетаріанське | vegetarian | vegetarisch | vegetariano |  |  |
| `discover.mood.tags.vegan` | веганське | vegan | vegan | vegano |  |  |
| `discover.mood.positive.asian` | азійське | Asian | asiatisch | asiático |  |  |
| `discover.mood.positive.baked` | запечене | baked | aus dem Ofen | assado |  |  |
| `discover.mood.negative.vegan` | веганське | vegan | vegan | vegano | (Рядок цитують документи.) | «веганське» стоїть у групі «Не хочеться» поруч із «без м'яса» (чипи з обмежень A3, Т59) і читається як «не хочу веганського». Може, «лише веганське» або перенести в «Хочеться»? |
| `discover.mood.negative.noPork` | без свинини | no pork | ohne Schweinefleisch | sem porco | de: «ohne Schwein» → «ohne Schweinefleisch». (Рядок цитують документи.) |  |
| `discover.mood.negative.avoid_liver` | без печінки | no liver | ohne Leber | sem fígado |  |  |
| `discover.mood.negative.avoid_cilantro` | без кінзи | no cilantro | ohne Koriander | sem coentro |  |  |
| `discover.mood.negative.avoid_olives` | без оливок | no olives | ohne Oliven | sem azeitonas | uk: «маслин» → «оливок», як у знайомстві («оливки»). |  |
| `discover.mood.negative.allergen_lactose` | без лактози | lactose-free | laktosefrei | sem lactose |  |  |
| `discover.mood.negative.allergen_nuts` | без горіхів | no nuts | ohne Nüsse | sem castanhas | pt: «nozes» → «castanhas», як у знайомстві. |  |
| `discover.mood.negative.allergen_peanuts` | без арахісу | no peanuts | ohne Erdnüsse | sem amendoim |  |  |
| `discover.mood.negative.allergen_eggs` | без яєць | no eggs | ohne Eier | sem ovos |  |  |
| `discover.mood.negative.allergen_seafood` | без морепродуктів | no seafood | ohne Meeresfrüchte | sem frutos do mar |  |  |
| `discover.time.upTo` | до {{minutes}} хв | up to {{minutes}} min | bis {{minutes}} Min. | até {{minutes}} min |  |  |
| `discover.time.atLeast` | {{minutes}}+ хв | {{minutes}}+ min | {{minutes}}+ Min. | {{minutes}}+ min |  |  |
| `discover.servings.title` | Порції | Servings | Portionen | Porções |  |  |
| `discover.servings.unit_*` | порція / порції / порцій / порції | serving / servings | Portion / Portionen | porção / porções / porções |  |  |
| `discover.results.title` | Що можна приготувати | What you can cook | Was du kochen kannst | O que dá para cozinhar |  |  |
| `discover.results.sortTime` | За часом | Quickest | Am schnellsten | Mais rápidas |  |  |
| `discover.results.hasAll` | Є все | You have everything | Alles da | Tem tudo |  |  |
| `discover.results.missing` | Бракує: {{names}} | Missing: {{names}} | Es fehlt: {{names}} | Falta: {{names}} |  |  |
| `discover.results.emptyTitle` | Нічого не підібрали | Nothing found | Nichts gefunden | Nada encontrado |  |  |
| `discover.results.emptyText` | Прибери якусь умову або дай собі більше часу. | Drop a condition or give yourself more time. | Lass eine Bedingung weg oder nimm dir mehr Zeit. | Tire alguma condição ou reserve mais tempo. |  |  |
| `discover.results.generate` | Згенерувати рецепт із цих продуктів | Generate a recipe from these ingredients | Rezept aus diesen Zutaten erstellen | Gerar receita com estes ingredientes | en/de/pt: «продукти» як вище. (Рядок цитують документи.) |  |
| `discover.results.generateHint` | Складемо новий рецепт із того, що є вдома | We'll write a new recipe from what you have at home | Wir schreiben ein neues Rezept aus dem, was da ist | Escrevemos uma receita nova com o que você tem em casa | Змінено 07.12.2026: тепер це підпис першої картки C5, тож «Не те, що хотілося?» прибрано. |  |

### C4 · Фото продуктів (Т120)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `discover.photo.title` | Сфотографуй продукти | Take a photo of your ingredients | Fotografiere deine Zutaten | Fotografe seus ingredientes | en/de/pt: «продукти» → ingredients / Zutaten / ingredientes. |  |
| `discover.photo.hint` | Холодильник, полицю чи стіл: знайдемо, що є на фото. | Your fridge, a shelf or the table: we'll find what's in the photo. | Kühlschrank, Regal oder Tisch: Wir finden, was auf dem Foto ist. | Geladeira, prateleira ou mesa: a gente encontra o que tem na foto. |  |  |
| `discover.photo.deniedText` | Дозволь камеру в налаштуваннях або обери фото з галереї. | Allow the camera in settings, or pick a photo from your gallery. | Erlaube die Kamera in den Einstellungen oder wähle ein Foto aus der Galerie. | Permita a câmera nos ajustes ou escolha uma foto da galeria. |  |  |
| `discover.photo.recognizing` | Розпізнаємо продукти… | Recognizing ingredients… | Zutaten werden erkannt… | Reconhecendo ingredientes… | en: американський правопис + ingredients. |  |
| `discover.photo.foundTitle_*` | Знайшли {{count}} продукт / Знайшли {{count}} продукти / Знайшли {{count}} продуктів / Знайшли {{count}} продукту | Found {{count}} ingredient / Found {{count}} ingredients | {{count}} Zutat gefunden / {{count}} Zutaten gefunden | {{count}} ingrediente encontrado / {{count}} de ingredientes encontrados / {{count}} ingredientes encontrados | en/de/pt: як вище. pt-форма «many» (для мільйонів) — так вимагають правила множини pt. |  |
| `discover.photo.foundHint` | Прибери зайве й додай пропущене. | Remove what's wrong and add what's missing. | Entferne, was nicht passt, und ergänze, was fehlt. | Tire o que não tem e adicione o que faltou. |  |  |
| `discover.photo.remove` | Прибрати: {{name}} | Remove {{name}} | {{name}} entfernen | Remover {{name}} |  |  |
| `discover.photo.confirm_*` | Додати {{count}} продукт / Додати {{count}} продукти / Додати {{count}} продуктів / Додати {{count}} продукту | Add {{count}} ingredient / Add {{count}} ingredients | {{count}} Zutat hinzufügen / {{count}} Zutaten hinzufügen | Adicionar {{count}} ingrediente / Adicionar {{count}} de ingredientes / Adicionar {{count}} ingredientes | en/de/pt: як вище. (Рядок цитують документи.) |  |
| `discover.photo.emptyTitle` | Нічого не знайшли | Nothing found | Nichts gefunden | Nada encontrado |  |  |
| `discover.photo.emptyText` | Спробуй зняти ближче й при кращому світлі. | Try again closer up and in better light. | Versuch es näher und bei besserem Licht. | Tente de mais perto e com mais luz. |  |  |
| `discover.photo.offlineText` | Без мережі фото не розпізнати. Відміть продукти вручну. | Photos can't be recognized offline. Mark the ingredients by hand. | Ohne Netz lässt sich das Foto nicht erkennen. Wähle die Zutaten selbst aus. | Sem internet não dá para reconhecer a foto. Marque os ingredientes manualmente. | en: recognised → recognized; en/de/pt: «продукти» як вище. |  |
| `discover.photo.errorTitle` | Не вдалося розпізнати фото | Couldn't recognize the photo | Foto konnte nicht erkannt werden | Não deu para reconhecer a foto | en: американський правопис. |  |

### D1 · Рецепт (Т41)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `recipe.difficulty.easy` | легко | easy | leicht | fácil |  |  |
| `recipe.difficulty.medium` | середньо | medium | mittel | média |  |  |
| `recipe.difficulty.hard` | складно | hard | schwer | difícil |  |  |
| `recipe.ingredients` | Що треба | What you need | Was du brauchst | Do que você precisa |  |  |
| `recipe.steps` | Як готуємо | How we cook | So kochen wir | Como fazemos |  | en «How we cook», de «So kochen wir», pt «Como fazemos» — дослівно з «Як готуємо». Для en природніше «Method» або «How to make it». Лишити? |
| `recipe.stepHint` | Показує повний текст кроку | Shows the full step text | Zeigt den ganzen Text des Schritts | Mostra o texto completo do passo |  |  |
| `recipe.conflict.title` | Вже готуєш “{{title}}” | You're already cooking “{{title}}” | Du kochst schon „{{title}}“ | Você já está cozinhando “{{title}}” | (Рядок цитують документи.) |  |
| `recipe.conflict.return` | Повернутись до готування | Back to cooking | Zurück zum Kochen | Voltar ao preparo | pt: «Voltar a cozinhar» → «Voltar ao preparo», як `recipe.resume` (в uk обидва — «Повернутись до готування»). (Рядок цитують документи.) |  |
| `recipe.conflict.replace` | Завершити й почати це | Finish it and start this | Beenden und das hier starten | Terminar e começar esta | pt: «Encerrar» → «Terminar», як в інших кнопках завершення. (Рядок цитують документи.) |  |
| `recipe.unavailable.title` | Рецепт недоступний | Recipe unavailable | Rezept nicht verfügbar | Receita indisponível |  |  |
| `recipe.unavailable.message` | Його видалили або зробили приватним | It was deleted or made private | Es wurde gelöscht oder auf privat gestellt | Foi excluída ou ficou privada | pt: «apagada» → «excluída», як усюди в pt. |  |
| `recipe.error` | Рецепт не завантажився | The recipe didn't load | Das Rezept wurde nicht geladen | A receita não carregou |  |  |
| `recipe.writeOwn` | Дописати своє | Make it mine | Eigenes ergänzen | Fazer do meu jeito | de: «Eigene Notizen» → «Eigenes ergänzen»: так кнопку вже називав порожній стан «Переписані» (H1) і знайомство. (Рядок цитують документи.) |  |
| `recipe.save` | Зберегти в книгу | Save to book | Im Buch speichern | Salvar no livro |  |  |
| `recipe.basedOn` | за рецептом «{{title}}» | based on “{{title}}” | nach dem Rezept „{{title}}“ | a partir da receita “{{title}}” |  |  |
| `recipe.menu.title` | Меню рецепта | Recipe menu | Rezeptmenü | Menu da receita |  |  |
| `recipe.menu.makePublic` | Зробити публічним | Make public | Öffentlich machen | Tornar pública |  |  |
| `recipe.visibilityToast.private` | Рецепт тепер приватний | The recipe is private now | Das Rezept ist jetzt privat | A receita agora é privada |  |  |
| `recipe.visibilityToast.public` | Рецепт тепер бачать усі | Everyone can see the recipe now | Das Rezept sehen jetzt alle | Agora todos veem a receita |  |  |
| `recipe.delete.message` | Рецепт зникне з книги. Копії, які переписали інші, лишаться | The recipe will disappear from your book. Copies other people rewrote will stay | Das Rezept verschwindet aus deinem Buch. Kopien anderer bleiben | A receita sai do seu livro. As cópias reescritas por outros continuam | en: «leaves your book. Copies others rewrote stay» → природніше речення. |  |
| `recipe.source.from` | За матеріалами: {{name}} | Based on material from {{name}} | Nach Material von {{name}} | Com base em material de {{name}} | (Рядок цитують документи.) | Формат підпису джерела (CC BY-SA) варто звірити з вимогами ліцензії. |
| `recipe.source.license` | Ліцензія: {{license}} | License: {{license}} | Lizenz: {{license}} | Licença: {{license}} | en: Licence → License (американський правопис). (Рядок цитують документи.) |  |

### D1 «Спільнота», D3, D4 · Коментарі й фото (Т71)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `recipe.community.cooked` | Приготували | Cooked it | Nachgekocht | Quem fez | (Рядок цитують документи.) | pt «Quem fez» (хто приготував) — вільний переклад «Приготували». Згодні? |
| `comments.title` | Коментарі й питання | Comments and questions | Kommentare und Fragen | Comentários e perguntas |  |  |
| `comments.tabs.question` | Питання | Questions | Fragen | Perguntas |  |  |
| `comments.kinds.question` | Питання | Question | Frage | Pergunta |  |  |
| `comments.placeholder.comment` | Напиши коментар | Write a comment | Schreib einen Kommentar | Escreva um comentário |  |  |
| `comments.placeholder.question` | Запитай про рецепт | Ask about the recipe | Frag etwas zum Rezept | Pergunte sobre a receita |  |  |
| `comments.empty.comment` | Ще ніхто не коментував. Будь першим | No comments yet. Be the first | Noch keine Kommentare. Schreib den ersten | Ainda não há comentários. Seja o primeiro | de: «Sei die erste Person» → «Schreib den ersten». (Рядок цитують документи.) | uk «Будь першим» — чоловічий рід (рядок із D-recipe.md, тому не змінював). Нейтрально: «Коментарів ще немає. Напиши перший». Те саме в pt «Seja o primeiro». |
| `comments.empty.question` | Питань ще немає. Запитай першим | No questions yet. Ask the first | Noch keine Fragen. Stell die erste | Ainda não há perguntas. Faça a primeira | (Рядок цитують документи.) | uk «Запитай першим» — чоловічий рід. Нейтрально: «Питань ще немає. Постав перше». |
| `comments.loadFailed` | Не вдалося завантажити коментарі | Couldn't load the comments | Kommentare konnten nicht geladen werden | Não foi possível carregar os comentários |  |  |
| `comments.failed` | Не вдалося. Спробуй ще раз | Something went wrong. Try again | Das hat nicht geklappt. Versuch es noch einmal | Não deu certo. Tente de novo |  |  |
| `comments.sending` | Надсилається… | Sending… | Wird gesendet… | Enviando… |  |  |
| `comments.replyTo` | Відповідь для {{name}} | Replying to {{name}} | Antwort an {{name}} | Respondendo a {{name}} |  |  |
| `comments.delete.message` | Разом із ним зникнуть і відповіді. | Its replies will go with it. | Die Antworten werden mitgelöscht. | As respostas também serão excluídas. |  |  |
| `comments.a11y.like` | Вподобати | Like | Gefällt mir | Curtir |  |  |
| `comments.a11y.more` | Ще дії | More actions | Weitere Aktionen | Mais ações |  |  |
| `comments.a11y.photo` | Фото в записі | Photo in the post | Foto im Beitrag | Foto na publicação |  |  |
| `comments.a11y.photoBy` | Фото від {{name}} | Photo by {{name}} | Foto von {{name}} | Foto de {{name}} |  |  |
| `comments.a11y.removePhoto` | Прибрати фото | Remove the photo | Foto entfernen | Remover foto |  |  |
| `comments.a11y.cancelReply` | Скасувати відповідь | Cancel reply | Antwort abbrechen | Cancelar resposta |  |  |
| `cookedPhotos.empty` | Фото ще немає. Приготуй і покажи першим | No photos yet. Cook it and show it first | Noch keine Fotos. Koch es nach und zeig das erste | Ainda não há fotos. Faça e mostre primeiro | de: «als Erste\*r» → «zeig das erste» (без зірочки). (Рядок цитують документи.) | uk «покажи першим» — чоловічий рід. Нейтрально: «Приготуй і покажи перше». |
| `cookedPhotos.loadFailed` | Не вдалося завантажити фото | Couldn't load the photos | Fotos konnten nicht geladen werden | Não foi possível carregar as fotos |  |  |
| `cookedPhotos.caption.title` | Підпис до фото | Photo caption | Bildunterschrift | Legenda da foto |  |  |
| `cookedPhotos.a11y.photoBy` | Фото від {{name}} | Photo by {{name}} | Foto von {{name}} | Foto de {{name}} |  |  |
| `cookedPhotos.a11y.newPhoto` | Нове фото | New photo | Neues Foto | Foto nova |  |  |

### I6 · Скарга (Т66)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `report.title` | Скарга | Report | Meldung | Denúncia |  |  |
| `report.reasons.spam` | Спам | Spam | Spam | Spam |  |  |
| `report.reasons.offensive` | Образливий вміст | Offensive content | Beleidigender Inhalt | Conteúdo ofensivo |  |  |
| `report.reasons.dangerous` | Небезпечна порада | Dangerous advice | Gefährlicher Rat | Conselho perigoso |  |  |
| `report.reasons.not_author` | Чуже авторство | Not the author's work | Fremdes Werk | Não é do autor | en: «Not the author's own» → «Not the author's work». |  |
| `report.thanks` | Дякуємо, перевіримо | Thanks, we'll take a look | Danke, wir sehen es uns an | Obrigado, vamos verificar | (Рядок цитують документи.) | pt «Obrigado» — чоловічий рід від імені застосунку; так прийнято. Лишити? |
| `report.failed` | Не вдалося надіслати скаргу. Спробуй ще раз | Couldn't send the report. Try again | Meldung nicht gesendet. Versuch es noch einmal | Não foi possível enviar a denúncia. Tente de novo |  |  |
| `report.blockFailed` | Не вдалося заблокувати. Спробуй ще раз | Couldn't block. Try again | Blockieren fehlgeschlagen. Versuch es noch einmal | Não foi possível bloquear. Tente de novo |  |  |
| `report.blockConfirm.title` | Заблокувати автора? | Block the author? | Autor blockieren? | Bloquear o autor? |  |  |

### E · Редактор (виправлені рядки)

Тут лише рядки, які я змінив або щодо яких є питання: решту редактора задають документи.

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `editor.create.manual` | Написати самому | Write it myself | Selbst schreiben | Escrever eu mesmo | (Рядок цитують документи.) | uk «Написати самому» — чоловічий рід (рядок цитує E-create.md). Нейтрально: «Написати самостійно». pt «Escrever eu mesmo» — теж чоловічий. |
| `editor.places.multicooker` | Мультиварка | Multicooker | Multikocher | Panela elétrica | en: «Slow cooker» → «Multicooker». |  |
| `editor.ring.drain` | Пора злити | Drain it | Abgießen | Hora de escorrer | en: «Time to drain» → «Drain it», в один стиль із «Take it off», «Take it out». (Рядок цитують документи.) | de: «Runter damit» розмовне, решта — інфінітиви («Abgießen», «Wenden»). Вирівняти? |
| `editor.ring.flip` | Пора перевернути | Flip it | Wenden | Hora de virar | en: «Time to flip» → «Flip it». (Рядок цитують документи.) |  |
| `editor.stepsScreen.title` | Коротко | In short | Kurz | Resumo | en: «Short» → «In short», у пару до «In detail». (Рядок цитують документи.) |  |
| `editor.stepsScreen.ring` | Що написати, коли готово | What to say when it's done | Text, wenn es fertig ist | O que dizer quando estiver pronto | de: «Was steht da, wenn es fertig ist» → «Text, wenn es fertig ist». (Рядок цитують документи.) |  |
| `editor.stepsScreen.parallelFailed` | Не вдалося розкласти — спробуй ще | Couldn't lay it out — try again | Planen hat nicht geklappt – versuch es noch einmal | Não deu para organizar — tente de novo | de: тире «—» → «–», як прийнято в німецькій. (Рядок цитують документи.) |  |
| `editor.review.viewTracks` | Доріжки | Lanes | Bahnen | Faixas | «Доріжки»: en Lanes, de Bahnen, pt Faixas. Пейвол казав tracks / Spuren / trilhas — тепер так само, як тут. | Чи влаштовує lanes / Bahnen / faixas як переклад «Доріжки» в усьому застосунку? |
| `editor.review.save` | Підтвердити | Confirm | Bestätigen | Confirmar | (Рядок цитують документи.) |  |
| `editor.review.newRecipe` | Новий рецепт | New recipe | Neues Rezept | Nova receita | Шапка E7 після імпорту й генерації. (Рядок цитують документи.) |  |
| `editor.review.unsure` | У пунктирі — те, в чому AI не впевнений: {{count}} | Dashed values are the ones AI is unsure of: {{count}} | Gestrichelt: Werte, bei denen die KI unsicher ist: {{count}} | Em tracejado: valores em que a IA não tem certeza: {{count}} | Підказка над «Підтвердити». (Рядок цитують документи.) |  |
| `editor.review.servings_*` | {{count}} порція / порції / порцій / порції | {{count}} serving / servings | {{count}} Portion / Portionen | {{count}} porção / porções / porções |  |  |
| `editor.review.tracks_*` | {{count}} доріжка / доріжки / доріжок / доріжки | {{count}} lane / lanes | {{count}} Bahn / Bahnen | {{count}} faixa / faixas / faixas |  |  |
| `editor.ingredients.pasteHint.title` | Маєш готовий список? | Got a list already? | Schon eine Liste? | Já tem uma lista? | Новий рядок (E3, 08.12.2026). |  |
| `editor.ingredients.pasteHint.body` | Скопіюй інгредієнти з сайту чи нотаток і встав разом. Назву, кількість і одиницю розкладемо самі. | Copy the ingredients from a website or your notes and paste them all at once. We’ll sort out the name, amount and unit. | Kopiere die Zutaten von einer Website oder aus deinen Notizen und füge sie auf einmal ein. Name, Menge und Einheit sortieren wir selbst. | Copie os ingredientes de um site ou das suas notas e cole tudo de uma vez. Nós separamos o nome, a quantidade e a unidade. | Новий рядок (E3). (Рядок цитують документи.) |  |
| `editor.ingredients.pasteHint.exampleLine` · `exampleName` · `exampleAmount` · `exampleUnit` | борошно — 200 г · борошно · 200 · г | flour — 200 g · flour · 200 · g | Mehl — 200 g · Mehl · 200 · g | farinha — 200 g · farinha · 200 · g | Приклад розбору в блоці E3. |  |
| `editor.ingredients.amountShort` | к-ть | qty | Mng. | qtd | Заповнювач вузького поля кількості в рядку E3; читач екрана чує повне «Кількість». | Чи зрозуміле скорочення? |
| `editor.stepsScreen.photoChip` | Фото | Photo | Foto | Foto | Чип у відкритому кроці E4; читач екрана чує «Додати фото». |  |
| `editor.stepsScreen.summary` | {{place}} · {{duration}} | {{place}} · {{duration}} | {{place}} · {{duration}} | {{place}} · {{duration}} | Підпис згорнутого кроку E4 («Сковорідка · 4 хв»). |  |

### E6 · Генерація рецепта (Т60)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `generate.placeholder` | Чого хочеться? Наприклад, щось швидке з куркою й рисом | What do you feel like? For example, something quick with chicken and rice | Worauf hast du Lust? Zum Beispiel etwas Schnelles mit Hähnchen und Reis | O que você quer comer? Por exemplo, algo rápido com frango e arroz |  | Т60: приклади й підказка в полі. Влаштовують страви й тон? |
| `generate.productsTitle` | Продукти | Ingredients | Zutaten | Ingredientes | en: «Products» → «Ingredients». |  |
| `generate.removeProduct` | Прибрати «{{name}}» | Remove “{{name}}” | „{{name}}“ entfernen | Remover “{{name}}” |  |  |
| `generate.chipsTitle` | Уточнити | Narrow it down | Genauer | Especificar |  |  |
| `generate.chips.forOne` | На одного | For one | Für eine Person | Para uma pessoa | pt: «Para um» → «Para uma pessoa». (Рядок цитують документи.) |  |
| `generate.waiting` | Складаємо рецепт… | Writing the recipe… | Rezept wird geschrieben… | Escrevendo a receita… |  |  |
| `generate.failed` | Не вдалося згенерувати рецепт | Couldn't generate the recipe | Rezept konnte nicht erstellt werden | Não foi possível gerar a receita |  |  |
| `generate.remaining` | Залишилось: {{left}} | Left: {{left}} | Übrig: {{left}} | Restam: {{left}} |  |  |
| `generate.remainingHint` | Стільки AI-дій залишилось на сьогодні: генерація, розкладання й переклад. Ліміт оновлюється щодня | AI actions left today: generating, laying out and translating. The limit resets every day | So viele KI-Aktionen sind heute übrig: Erstellen, Aufteilen und Übersetzen. Das Limit wird täglich erneuert | Ações de IA restantes hoje: gerar, organizar e traduzir. O limite renova todo dia |  | В uk пишемо «AI» латиницею (і в «Згенерувати з AI»). Лишити чи «ШІ»? |

### F10 · Швидкий таймер і дрібниці готування

Тексти F10 (назви процесів, «Назва», «хв», «с», підпис сповіщення) і рядки режиму готування, які я виправив.

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `notificationsPrimer.sample.title` | Пора зняти: макарони | Time's up: pasta | Zeit ist um: Nudeln | Hora de tirar: macarrão | en/de: приклад сповіщення тепер такий самий, як справжнє («Time's up: …», «Zeit ist um: …»). |  |
| `cooking.ongoing.channel` | Таймери, що йдуть | Running timers | Laufende Timer | Timers em andamento |  | Постійне сповіщення Android (фаза 5): тексти ще ніхто не бачив на пристрої. |
| `cooking.ongoing.running` | {{label}} — до {{time}} | {{label}} — until {{time}} | {{label}} – bis {{time}} | {{label}} — até {{time}} | de: тире «—» → «–». |  |
| `cooking.ongoing.ringing` | {{label}} — пора зняти | {{label}} — time's up | {{label}} – Zeit ist um | {{label}} — hora de tirar | de: тире «—» → «–». |  |
| `cooking.ongoing.labelDish` | {{label}} · {{dish}} | {{label}} · {{dish}} | {{label}} · {{dish}} | {{label}} · {{dish}} |  |  |
| `cooking.quickTimer.process.boil` | варю | boiling | koche | cozinhando |  |  |
| `cooking.quickTimer.process.fry` | смажу | frying | brate | fritando |  |  |
| `cooking.quickTimer.process.bake` | запікаю | baking | backe | assando |  |  |
| `cooking.quickTimer.process.rest` | настоюю | resting | lasse ruhen | descansando | de: «ziehen lassen» → «lasse ruhen»: решта назв — перша особа («koche», «brate»), а «настоюю» в en/pt — «resting / descansando». | Назви процесів в uk — перша особа («варю», «смажу»), в en/pt — дієприкметники («boiling»). Так задумано? |
| `cooking.quickTimer.minutes` | хв | min | Min. | min |  |  |
| `cooking.quickTimer.seconds` | с | sec | Sek. | s |  |  |
| `cooking.stepTimer.add` | Додати таймер | Add a timer | Timer hinzufügen | Adicionar timer | Підпис «+» біля блоку таймерів для читача екрана. |  |
| `cooking.stepTimer.caption` | Крок {{index}} · {{track}} | Step {{index}} · {{track}} | Schritt {{index}} · {{track}} | Passo {{index}} · {{track}} | Підзаголовок шторки свого таймера. |  |
| `cooking.stepTimer.captionNoTrack` | Крок {{index}} | Step {{index}} | Schritt {{index}} | Passo {{index}} | Те саме, коли в кроку немає посуду. |  |
| `cooking.prep.pickerEverywhere` | Усі рецепти | All recipes | Alle Rezepte | Todas as receitas | Розділ шторки «Додати страву». (Рядок цитують документи.) |  |
| `cooking.prep.pickerSearching` | Шукаю серед усіх рецептів… | Searching all recipes… | Suche in allen Rezepten… | Buscando em todas as receitas… |  |  |
| `cooking.prep.pickerOffline` | Без мережі шукаю лише в книзі | Offline: searching your book only | Offline: Suche nur im Buch | Sem internet: buscando só no seu livro | (Рядок цитують документи.) |  |
| `cooking.prep.pickerSearchFailed` | Не вдалося пошукати серед усіх рецептів | Couldn't search all recipes | Suche in allen Rezepten fehlgeschlagen | Não foi possível buscar em todas as receitas |  |  |
| `cooking.prep.pickerEverywhereNone` | Серед усіх рецептів теж немає | Not among all recipes either | Auch unter allen Rezepten nicht | Também não está entre todas as receitas |  |  |
| `cooking.prep.pickerLoading` | Завантажую… | Loading… | Wird geladen… | Carregando… | (Рядок цитують документи.) |  |
| `cooking.prep.pickerLoadFailed` | Не вдалося завантажити рецепт | Couldn't load the recipe | Rezept konnte nicht geladen werden | Não foi possível carregar a receita | Тост. (Рядок цитують документи.) |  |
| `cooking.finish.shareText` | Сьогодні на столі — «{{title}}», приготовано з CookMore. Класний рецепт! | On the table today: “{{title}}”, cooked with CookMore. Great recipe! | Heute auf dem Tisch: „{{title}}“, gekocht mit CookMore. Tolles Rezept! | Hoje na mesa: “{{title}}”, feito com o CookMore. Receita ótima! | Підпис до «Поділитись» на F7; uk безособово, щоб не вгадувати рід. (Рядок цитують документи.) |  |
| `cooking.finish.madeWith` | приготовано з CookMore | cooked with CookMore | gekocht mit CookMore | feito com o CookMore | Напис на листівці праворуч від зірок. (Рядок цитують документи.) |  |
| `cooking.finish.hintEmpty` | Тапни зірки, щоб оцінити, і рамку — щоб додати фото | Tap the stars to rate and the frame to add a photo | Tippe auf die Sterne zum Bewerten und auf den Rahmen für ein Foto | Toque nas estrelas para avaliar e no quadro para adicionar uma foto | (Рядок цитують документи.) |  |
| `cooking.finish.hintPhoto` | Друзі отримають цю листівку картинкою | Friends will get this postcard as a picture | Deine Freunde bekommen diese Karte als Bild | Seus amigos vão receber este cartão como imagem | (Рядок цитують документи.) |  |
| `cooking.finish.shareCard` | Поділитись листівкою | Share the postcard | Karte teilen | Compartilhar o cartão | (Рядок цитують документи.) |  |
| `cooking.finish.noteLabel` | Нотатка до рецепта | Note to the recipe | Notiz zum Rezept | Nota para a receita |  |  |
| `cooking.finish.noteCount` | {{count}} / {{max}} | {{count}} / {{max}} | {{count}} / {{max}} | {{count}} / {{max}} |  |  |
| `cooking.finish.noteHint` | Буде в рецепті, у «Мої нотатки» | It will be in the recipe, under “My notes” | Steht dann im Rezept unter „Meine Notizen“ | Vai ficar na receita, em “Minhas notas” | Змінено: було «нотатка ляже в зошит цього рецепта». (Рядок цитують документи.) |  |
| `recipe.cover.mine` | Моє · {{date}} | Mine · {{date}} | Meins · {{date}} | Minha · {{date}} | Мітка на моєму фото з F7. (Рядок цитують документи.) |  |
| `recipe.cover.caption` | «{{caption}}» | “{{caption}}” | „{{caption}}“ | “{{caption}}” | Мій підпис до фото під рамкою. |  |
| `recipe.cover.position` | Фото {{current}} з {{total}} | Photo {{current}} of {{total}} | Foto {{current}} von {{total}} | Foto {{current}} de {{total}} | Для читача екрана. |  |
| `recipe.notes.title` | Мої нотатки | My notes | Meine Notizen | Minhas notas | (Рядок цитують документи.) |  |
| `recipe.notes.add` | Дописати | Add a note | Notiz schreiben | Anotar | (Рядок цитують документи.) |  |
| `recipe.notes.when` | {{date}} · {{source}} | {{date}} · {{source}} | {{date}} · {{source}} | {{date}} · {{source}} |  |  |
| `recipe.notes.source.cooking` | під час готування | while cooking | beim Kochen | durante o preparo | (Рядок цитують документи.) |  |
| `recipe.notes.source.finish` | після готування | after cooking | nach dem Kochen | depois do preparo | (Рядок цитують документи.) |  |
| `recipe.notes.source.recipe` | у рецепті | in the recipe | im Rezept | na receita | (Рядок цитують документи.) |  |
| `cooking.timers.expand` | Розгорнути таймери | Expand timers | Timer aufklappen | Expandir timers | pt: «Abrir» → «Expandir», у пару до «Recolher». |  |
| `cooking.step.stateRunning` | таймер уже вгорі — іди далі | the timer is up top — keep going | der Timer läuft oben – mach weiter | o timer está lá em cima — siga em frente | de: тире «—» → «–». |  |
| `cooking.dependency.title` | {{label}} ще на таймері — {{time}} | {{label}} is still on the timer — {{time}} | {{label}} läuft noch – {{time}} | {{label}} ainda está no timer — {{time}} | de: тире «—» → «–». |  |
| `cooking.prep.checklist` | Що треба | What you need | Was du brauchst | Do que você precisa | pt: «O que você precisa» → «Do que você precisa», як `recipe.ingredients`. |  |
| `cooking.prep.prepSteps` | Можна зробити зараз | Can be done now | Geht schon jetzt | Dá para fazer agora | en: «You can do now» → «Can be done now». |  |

### G1–G3 · Список покупок (Т52)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `shopping.itemLabel` | {{name}} — {{quantity}} | {{name}} — {{quantity}} | {{name}} — {{quantity}} | {{name}} — {{quantity}} |  |  |
| `shopping.a11y.openItem` | Відкриває позицію | Opens the item | Öffnet den Eintrag | Abre o item |  |  |
| `shopping.fromRecipes_*` | з рецепта: {{titles}} / з рецептів: {{titles}} / з рецептів: {{titles}} / з рецептів: {{titles}} | from recipe: {{titles}} / from recipes: {{titles}} | aus dem Rezept: {{titles}} / aus den Rezepten: {{titles}} | da receita: {{titles}} / das receitas: {{titles}} / das receitas: {{titles}} |  |  |
| `shopping.manual` | Додано вручну | Added by hand | Von Hand hinzugefügt | Adicionado à mão | (Рядок цитують документи.) | Т53: розділ «Додано вручну» — припущення агента. |
| `shopping.departments.produce` | Овочі й фрукти | Fruit & vegetables | Obst & Gemüse | Hortifrúti | (Рядок цитують документи.) | Назви відділів: en «Pantry staples», de «Vorrat» для «Бакалія», pt «Hortifrúti», «Mercearia» — чи так підписано відділи у ваших магазинах? |
| `shopping.departments.frozen` | Заморожене | Frozen | Tiefkühlkost | Congelados | de: «Tiefkühl» (неповне слово) → «Tiefkühlkost». (Рядок цитують документи.) |  |
| `shopping.addPlaceholder` | Додати продукт | Add an item | Artikel hinzufügen | Adicionar item |  |  |
| `shopping.sectionLabel` | {{title}}, {{count}} | {{title}}, {{count}} | {{title}}, {{count}} | {{title}}, {{count}} |  |  |
| `shopping.shareNote` | {{line}} ({{note}}) | {{line}} ({{note}}) | {{line}} ({{note}}) | {{line}} ({{note}}) |  |  |
| `shopping.menu.title` | Меню списку | List menu | Listenmenü | Menu da lista |  |  |
| `shopping.empty.title` | Список порожній | Your list is empty | Die Liste ist leer | A lista está vazia |  |  |
| `shopping.empty.message` | Додай продукти вручну або одразу з рецептів | Add items by hand or straight from recipes | Füge Artikel von Hand oder direkt aus Rezepten hinzu | Adicione itens à mão ou direto das receitas |  |  |
| `shopping.item.amount` | Кількість | Amount | Menge | Quantidade |  |  |
| `shopping.item.amountPlaceholder` | Наприклад, 1/2 | For example, 1/2 | Zum Beispiel 1/2 | Por exemplo, 1/2 |  |  |
| `shopping.item.amountError` | Введи число або дріб | Enter a number or a fraction | Gib eine Zahl oder einen Bruch ein | Digite um número ou uma fração |  |  |
| `shopping.item.unit` | Одиниця | Unit | Einheit | Unidade |  |  |
| `shopping.item.notePlaceholder` | Наприклад, без лактози | For example, lactose-free | Zum Beispiel laktosefrei | Por exemplo, sem lactose |  |  |
| `shopping.clearBoughtConfirm.title` | Очистити куплене? | Clear bought items? | Gekauftes entfernen? | Limpar comprados? |  |  |
| `shopping.clearBoughtConfirm.message_*` | {{count}} позиція зникне зі списку / {{count}} позиції зникнуть зі списку / {{count}} позицій зникнуть зі списку / {{count}} позиції зникнуть зі списку | {{count}} item will leave the list / {{count}} items will leave the list | {{count}} Artikel verschwindet von der Liste / {{count}} Artikel verschwinden von der Liste | {{count}} item vai sair da lista / {{count}} itens vão sair da lista / {{count}} itens vão sair da lista |  |  |
| `shopping.clearAllConfirm.message` | Список стане порожнім | The list will be empty | Die Liste wird leer | A lista vai ficar vazia |  |  |
| `shopping.add.tabs.recent` | Нещодавні | Recent | Zuletzt | Recentes |  |  |
| `shopping.add.searchPlaceholder` | Назва рецепта | Recipe name | Rezeptname | Nome da receita |  |  |
| `shopping.add.searchHint` | Введи назву й натисни «Пошук» | Type a name and tap Search | Gib einen Namen ein und tippe auf „Suchen“ | Digite um nome e toque em Buscar |  |  |
| `shopping.add.emptyBook` | У книзі ще немає рецептів | No recipes in your book yet | Noch keine Rezepte im Buch | Ainda não há receitas no livro |  |  |
| `shopping.add.emptyRecent` | Нещодавніх рецептів поки немає | No recent recipes yet | Noch keine zuletzt geöffneten Rezepte | Ainda não há receitas recentes |  |  |
| `shopping.add.emptySearch` | Нічого не знайшлось | Nothing found | Nichts gefunden | Nada encontrado | uk: «знайшлося» → «знайшлось», як у книзі. |  |
| `shopping.add.previewTitle` | Що додасться | What will be added | Was hinzukommt | O que será adicionado |  |  |
| `shopping.add.together` | разом із «{{titles}}» · {{quantity}} | together with “{{titles}}” · {{quantity}} | zusammen mit „{{titles}}“ · {{quantity}} | junto com “{{titles}}” · {{quantity}} |  |  |
| `shopping.add.inList` | уже в списку · разом {{quantity}} | already on the list · {{quantity}} in total | schon auf der Liste · zusammen {{quantity}} | já está na lista · total {{quantity}} |  |  |

### H1–H3 · Книга, колекції, історія (Т41, Т93)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `book.count_*` | {{count}} рецепт / {{count}} рецепти / {{count}} рецептів / {{count}} рецепта | {{count}} recipe / {{count}} recipes | {{count}} Rezept / {{count}} Rezepte | {{count}} receita / {{count}} receitas / {{count}} receitas |  |  |
| `book.parallel_*` | {{count}} процес / {{count}} процеси паралельно / {{count}} процесів паралельно / {{count}} процесу паралельно | {{count}} process / {{count}} processes at once | {{count}} Vorgang / {{count}} Vorgänge gleichzeitig | {{count}} processo / {{count}} processos em paralelo / {{count}} processos em paralelo |  |  |
| `book.historyScreen.elapsed` | Готувалось {{duration}} | Took {{duration}} | Dauer: {{duration}} | Levou {{duration}} |  |  |
| `book.historyScreen.servings_*` | {{count}} порція / {{count}} порції / {{count}} порцій / {{count}} порції | {{count}} serving / {{count}} servings | {{count}} Portion / {{count}} Portionen | {{count}} porção / {{count}} porções / {{count}} porções |  |  |
| `book.historyScreen.notes` | Нотатки | Notes | Notizen | Notas |  |  |
| `book.historyScreen.photo` | Фото страви | Photo of the dish | Foto des Gerichts | Foto do prato |  |  |
| `book.searchPlaceholder` | Пошук за назвою чи інгредієнтом | Search by name or ingredient | Nach Name oder Zutat suchen | Buscar por nome ou ingrediente |  |  |
| `book.sort.cooked` | Часто готую | Most cooked | Oft gekocht | Mais preparadas | en: «Cooked most» → «Most cooked». (Рядок цитують документи.) |  |
| `book.menu.title` | Меню рецепта | Recipe menu | Rezeptmenü | Menu da receita |  |  |
| `book.unsaved` | Прибрано з книги | Removed from book | Aus dem Buch entfernt | Tirada do livro |  |  |
| `book.collections.namePlaceholder` | Назва колекції | Collection name | Name der Sammlung | Nome da coleção |  |  |
| `book.collections.createAndAdd` | Створити й додати | Create and add | Erstellen und hinzufügen | Criar e adicionar |  |  |
| `book.empty.noResults` | Нічого не знайшлось | Nothing found | Nichts gefunden | Nada encontrado |  |  |
| `book.empty.noResultsHint` | Спробуй іншу назву чи інгредієнт | Try another name or ingredient | Versuch einen anderen Namen oder eine andere Zutat | Tente outro nome ou ingrediente |  |  |
| `book.empty.mine.title` | Тут будуть твої рецепти | Your recipes will live here | Hier stehen deine Rezepte | Suas receitas vão ficar aqui |  |  |
| `book.empty.mine.message` | Запиши рецепт, який готуєш найчастіше | Write down the recipe you cook most | Schreib das Rezept auf, das du am häufigsten kochst | Anote a receita que você mais prepara |  |  |
| `book.empty.saved.title` | Збережених поки немає | Nothing saved yet | Noch nichts gespeichert | Nada salvo ainda |  |  |
| `book.empty.saved.message` | Збережи рецепт закладкою на його сторінці | Save a recipe with the bookmark on its page | Speichere ein Rezept mit dem Lesezeichen auf seiner Seite | Salve uma receita com o marcador na página dela |  |  |
| `book.empty.rewritten.title` | Переписаних поки немає | Nothing rewritten yet | Noch nichts umgeschrieben | Nada reescrito ainda |  |  |
| `book.empty.rewritten.message` | Відкрий рецепт і натисни «Дописати своє» | Open a recipe and tap “Make it mine” | Öffne ein Rezept und tippe auf „Eigenes ergänzen“ | Abra uma receita e toque em “Fazer do meu jeito” | en/pt: назва кнопки в лапках тепер збігається з кнопкою на D1 («Make it mine», «Fazer do meu jeito»). |  |
| `book.empty.drafts.title` | Чернеток немає | No drafts | Keine Entwürfe | Sem rascunhos |  |  |
| `book.empty.drafts.message` | Незакінчений рецепт збережеться тут сам | Unfinished recipes are saved here automatically | Ein unfertiges Rezept wird hier von selbst gespeichert | Uma receita inacabada fica salva aqui sozinha | en: «is kept here by itself» → «are saved here automatically». |  |
| `book.sortSheet` | Сортування | Sort | Sortieren | Ordenar |  |  |
| `collection.missing` | Колекції більше немає | This collection is gone | Diese Sammlung gibt es nicht mehr | Esta coleção não existe mais |  |  |
| `collection.add.empty` | Усі рецепти книги вже в цій колекції | Every recipe in your book is already here | Alle Rezepte aus deinem Buch sind schon hier | Todas as receitas do livro já estão aqui |  |  |
| `collection.removed` | Прибрано з колекції | Removed from collection | Aus der Sammlung entfernt | Tirada da coleção |  |  |
| `collection.remove` | Прибрати з колекції | Remove from collection | Aus der Sammlung entfernen | Tirar da coleção |  |  |
| `collection.menu.title` | Меню колекції | Collection menu | Sammlungsmenü | Menu da coleção |  |  |
| `collection.dragHandle` | Перетягнути: {{title}} | Drag: {{title}} | Verschieben: {{title}} | Arrastar: {{title}} | de: «Ziehen» → «Verschieben», як у редакторі. |  |
| `collection.cover.title` | Обкладинка | Cover | Titelbild | Capa |  |  |
| `collection.delete.title` | Видалити колекцію «{{name}}»? | Delete “{{name}}”? | „{{name}}“ löschen? | Excluir “{{name}}”? |  |  |
| `collection.delete.message` | Рецепти лишаться в книзі | The recipes stay in your book | Die Rezepte bleiben in deinem Buch | As receitas continuam no livro |  |  |
| `collection.empty.title` | Колекція порожня | This collection is empty | Die Sammlung ist leer | A coleção está vazia |  |  |
| `collection.empty.message` | Додай сюди рецепти з книги | Add recipes from your book | Füge Rezepte aus deinem Buch hinzu | Adicione receitas do seu livro |  |  |

### I1–I5 · Люди, сповіщення, налаштування (Т68)

Тексти push-сповіщень лежать у коді (`domain/notifications/feed.ts`), а не в локалях, тож тут їх немає.

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `settings.title` | Налаштування | Settings | Einstellungen | Ajustes |  |  |
| `settings.account.email` | Пошта | Email | E-Mail | E-mail |  |  |
| `settings.account.methods` | Входи | Sign-in methods | Anmeldemethoden | Formas de entrar |  |  |
| `settings.account.methodNames.apple` | Apple | Apple | Apple | Apple |  |  |
| `settings.account.methodNames.google` | Google | Google | Google | Google |  |  |
| `settings.signOut.title` | Вийти з акаунта? | Sign out? | Abmelden? | Sair da conta? |  |  |
| `settings.signOut.body` | Рецепти й книга залишаться в акаунті. На цьому телефоні застосунок почне спочатку, доки не увійдеш знову. | Your recipes and book stay in your account. On this phone the app starts over until you sign in again. | Deine Rezepte und dein Buch bleiben im Konto. Auf diesem Handy startet die App neu, bis du dich wieder anmeldest. | Suas receitas e seu livro ficam na conta. Neste celular o app começa do zero até você entrar de novo. |  |  |
| `settings.signOut.failed` | Не вдалося вийти. Спробуй ще раз. | Couldn't sign out. Try again. | Abmelden fehlgeschlagen. Versuch es noch einmal. | Não foi possível sair. Tente de novo. |  |  |
| `settings.languages.en` | English | English | English | English |  |  |
| `settings.languages.de` | Deutsch | Deutsch | Deutsch | Deutsch |  |  |
| `settings.languages.pt` | Português | Português | Português | Português |  |  |
| `settings.cooking.processes.pot` | Каструля | Pot | Topf | Panela |  |  |
| `settings.cooking.processes.pan` | Сковорідка | Pan | Pfanne | Frigideira |  |  |
| `settings.cooking.processes.oven` | Духовка | Oven | Ofen | Forno |  |  |
| `settings.cooking.processes.kettle` | Чайник | Kettle | Wasserkocher | Chaleira |  |  |
| `settings.cooking.timerNotifications` | Таймери й нагадування | Timers and reminders | Timer und Erinnerungen | Timers e lembretes |  |  |
| `settings.saveFailed` | Не вдалося зберегти. Спробуй ще раз | Couldn't save. Try again | Speichern fehlgeschlagen. Versuch es noch einmal | Não foi possível salvar. Tente de novo |  |  |
| `settings.notifications.comments` | Коментарі й питання | Comments and questions | Kommentare und Fragen | Comentários e perguntas |  |  |
| `settings.notifications.systemOff` | Сповіщення вимкнені в налаштуваннях телефона | Notifications are off in your phone's settings | Benachrichtigungen sind in den Telefoneinstellungen aus | As notificações estão desativadas nas configurações do celular |  |  |
| `settings.visibility.private` | Лише я | Only me | Nur ich | Só eu |  |  |
| `settings.blocked.unblock` | Розблокувати | Unblock | Freigeben | Desbloquear | (Рядок цитують документи.) | de «Freigeben» — так у WhatsApp, але «Blockierung aufheben» однозначніше. Лишити? |
| `settings.blocked.empty` | Нікого не заблоковано | No one is blocked | Niemand ist blockiert | Ninguém está bloqueado |  |  |
| `settings.deleteAccount.body` | Назавжди буде видалено твої рецепти, фото, коментарі, книгу, список покупок і друзів. Повернути їх не вийде. | Your recipes, photos, comments, book, shopping list and friends will be deleted for good. They can't be restored. | Deine Rezepte, Fotos, Kommentare, dein Buch, deine Einkaufsliste und Freunde werden endgültig gelöscht. Sie lassen sich nicht wiederherstellen. | Suas receitas, fotos, comentários, livro, lista de compras e amigos serão excluídos para sempre. Não dá para recuperar. |  |  |
| `settings.deleteAccount.confirmHint` | Щоб підтвердити, введи слово {{word}} | To confirm, type {{word}} | Gib zur Bestätigung {{word}} ein | Para confirmar, digite {{word}} |  |  |
| `settings.deleteAccount.failed` | Не вдалося видалити акаунт. Спробуй ще раз | Couldn't delete the account. Try again | Konto konnte nicht gelöscht werden. Versuch es noch einmal | Não foi possível excluir a conta. Tente de novo |  |  |
| `people.noName` | Без імені | No name | Ohne Namen | Sem nome |  |  |
| `people.failed` | Не вдалося. Спробуй ще раз | That didn't work. Try again | Das hat nicht geklappt. Versuch es noch einmal | Não deu certo. Tente de novo |  |  |
| `people.block.done` | Заблоковано | Blocked | Blockiert | Bloqueado |  |  |
| `profile.guest.title` | Твій профіль | Your profile | Dein Profil | Seu perfil |  |  |
| `profile.guest.text` | Увійди, щоб зберегти свої дані | Sign in to keep your data | Melde dich an, um deine Daten zu sichern | Entre para guardar seus dados |  |  |
| `profile.addName` | Додай ім'я, щоб друзі тебе знайшли | Add your name so friends can find you | Gib deinen Namen an, damit Freunde dich finden | Adicione seu nome para os amigos te encontrarem |  |  |
| `profile.shareOwn` | Мої рецепти — тут | My recipes are here | Hier sind meine Rezepte | Minhas receitas estão aqui |  |  |
| `profile.shareOther` | Рецепти {{name}} — тут | {{name}}'s recipes are here | Hier sind die Rezepte von {{name}} | As receitas de {{name}} estão aqui |  |  |
| `profile.empty.recipesOwn` | Тут з'являться рецепти, які ти покажеш усім | Recipes you show to everyone will appear here | Rezepte, die du allen zeigst, erscheinen hier | As receitas que você mostrar a todos aparecem aqui |  |  |
| `profile.empty.recipesOther` | Публічних рецептів ще немає | No public recipes yet | Noch keine öffentlichen Rezepte | Ainda não há receitas públicas |  |  |
| `profile.empty.photos` | Фото страв ще немає | No dish photos yet | Noch keine Fotos von Gerichten | Ainda não há fotos de pratos |  |  |
| `profile.loadFailed` | Не вдалося завантажити профіль | Couldn't load the profile | Profil konnte nicht geladen werden | Não foi possível carregar o perfil |  |  |
| `profile.a11y.notificationsUnread` | Сповіщення, є непрочитані | Notifications, some unread | Benachrichtigungen, einige ungelesen | Notificações, há não lidas |  |  |
| `profile.a11y.settings` | Налаштування | Settings | Einstellungen | Ajustes | pt: «Configurações» → «Ajustes», як заголовок екрана. |  |
| `profile.a11y.more` | Ще | More | Mehr | Mais |  |  |
| `profile.a11y.editAvatar` | Змінити фото профілю | Change profile photo | Profilfoto ändern | Trocar foto do perfil |  |  |
| `profileEdit.title` | Редагувати профіль | Edit profile | Profil bearbeiten | Editar perfil |  |  |
| `profileEdit.name` | Ім'я | Name | Name | Nome |  |  |
| `profileEdit.namePlaceholder` | Як тебе звати | What's your name | Wie heißt du | Como você se chama |  |  |
| `profileEdit.bio` | Про себе | About you | Über dich | Sobre você |  |  |
| `profileEdit.bioPlaceholder` | Що любиш готувати | What do you like to cook | Was kochst du gern | O que você gosta de cozinhar |  |  |
| `profileEdit.failed` | Не вдалося зберегти. Спробуй ще раз | Couldn't save. Try again | Speichern fehlgeschlagen. Versuch es noch einmal | Não foi possível salvar. Tente de novo |  |  |
| `userProfile.cancelRequest.cancel` | Залишити | Keep | Behalten | Manter |  |  |
| `userProfile.invite.accepted` | Тепер ви друзі | You're friends now | Ihr seid jetzt Freunde | Agora vocês são amigos |  |  |
| `userProfile.invite.invalid` | Запрошення недійсне | This invite isn't valid | Diese Einladung ist ungültig | Este convite não é válido |  |  |
| `friends.searchPlaceholder` | Знайти людей за ім'ям | Find people by name | Leute nach Namen suchen | Encontrar pessoas pelo nome |  |  |
| `friends.searchHint` | Введи щонайменше два символи | Type at least two characters | Gib mindestens zwei Zeichen ein | Digite pelo menos dois caracteres |  |  |
| `friends.noResults` | Нікого не знайдено | No one found | Niemand gefunden | Ninguém encontrado |  |  |
| `friends.requestSubtitle` | Хоче дружити | Wants to be friends | Möchte befreundet sein | Quer ser seu amigo |  |  |
| `friends.emptyFriends` | Друзів поки немає. Знайди людей за ім'ям або запроси посиланням | No friends yet. Find people by name or invite them with a link | Noch keine Freunde. Suche Leute nach Namen oder lade sie per Link ein | Ainda sem amigos. Encontre pessoas pelo nome ou convide com um link |  |  |
| `friends.emptyRequests` | Нових запитів немає | No new requests | Keine neuen Anfragen | Nenhum pedido novo |  |  |
| `friends.inviteMessage` | Готуймо разом — додай мене в друзі | Let's cook together — add me as a friend | Lass uns zusammen kochen – füge mich als Freund hinzu | Vamos cozinhar juntos — me adicione como amigo |  |  |
| `friends.loadFailed` | Не вдалося завантажити друзів | Couldn't load friends | Freunde konnten nicht geladen werden | Não foi possível carregar os amigos |  |  |
| `notifications.empty` | Тут з'являться коментарі, питання й запити в друзі | Comments, questions and friend requests will appear here | Kommentare, Fragen und Freundschaftsanfragen erscheinen hier | Comentários, perguntas e pedidos de amizade aparecem aqui |  |  |
| `notifications.loadFailed` | Не вдалося завантажити сповіщення | Couldn't load notifications | Benachrichtigungen konnten nicht geladen werden | Não foi possível carregar as notificações |  |  |
| `notifications.kinds.comment` | Коментар від {{name}} | {{name}} commented on your recipe | {{name}} hat dein Rezept kommentiert | {{name}} comentou sua receita |  | У push (`feed.ts`) uk — «Новий коментар від {name}», у списку — «Коментар від {{name}}». Однаково чи так і треба? |
| `notifications.kinds.question` | Питання від {{name}} | {{name}} asked about your recipe | {{name}} hat eine Frage zu deinem Rezept | {{name}} perguntou sobre sua receita |  |  |
| `notifications.kinds.answer` | Відповідь від {{name}} | {{name}} answered your question | {{name}} hat deine Frage beantwortet | {{name}} respondeu sua pergunta |  |  |
| `notifications.kinds.friend_request` | Запит у друзі від {{name}} | {{name}} wants to be friends | {{name}} möchte mit dir befreundet sein | {{name}} quer ser seu amigo |  | pt «quer ser seu amigo» — чоловічий рід. Нейтрально: «enviou um pedido de amizade». Те саме в `friends.requestSubtitle`. |
| `notifications.kinds.friend_cooked` | {{name}} — готували за твоїм рецептом | {{name}} cooked your recipe | {{name}} hat dein Rezept gekocht | {{name}} preparou sua receita |  | uk «{{name}} — готували за твоїм рецептом» звучить як множина. Варіанти: «{{name}} приготував(-ла) за твоїм рецептом» або «За твоїм рецептом приготували: {{name}}». Той самий текст іде в push (`domain/notifications/feed.ts`), правити разом. |
| `notifications.someone` | Хтось | Someone | Jemand | Alguém |  |  |
| `notifications.banner.text` | Увімкни сповіщення, щоб не пропустити відповіді й запити | Turn on notifications so you don't miss answers and requests | Schalte Benachrichtigungen ein, um keine Antworten und Anfragen zu verpassen | Ative as notificações para não perder respostas e pedidos |  |  |
| `notifications.a11y.unread` | Непрочитане | Unread | Ungelesen | Não lida |  |  |

### J1 · Пейвол (Т64)

| Ключ | uk | en | de | pt | Примітка | Питання |
|---|---|---|---|---|---|---|
| `paywall.title` | Готуй без обмежень | Cook without limits | Koche ohne Grenzen | Cozinhe sem limites |  | Т64: заголовок, переваги, підписи цін — тон влаштовує? |
| `paywall.benefits.cooking` | Готування без обмежень | Unlimited cooking | Unbegrenzt kochen | Cozinhar sem limites |  |  |
| `paywall.benefits.ai` | AI складає рецепти, розкладає кроки на доріжки й перекладає | AI writes recipes, sorts steps into lanes and translates | KI schreibt Rezepte, verteilt Schritte auf Bahnen und übersetzt | A IA cria receitas, distribui os passos em faixas e traduz | «Доріжки»: en tracks → lanes, de Spuren → Bahnen, pt trilhas → faixas, як на перемикачі E7. |  |
| `paywall.benefits.book` | Скільки завгодно рецептів у книзі | As many recipes in your book as you like | Beliebig viele Rezepte im Buch | Quantas receitas quiser no livro |  |  |
| `paywall.benefits.shopping` | Покупки з кількох рецептів одразу | Shopping from several recipes at once | Einkaufen für mehrere Rezepte auf einmal | Compras de várias receitas de uma vez |  |  |
| `paywall.plans.weekly` | Тиждень | Week | Woche | Semana |  |  |
| `paywall.plans.annual` | Рік | Year | Jahr | Ano |  |  |
| `paywall.introBadge` | −{{percent}}% на перший тиждень | −{{percent}}% for the first week | −{{percent}} % in der ersten Woche | −{{percent}}% na primeira semana |  | uk/en/pt пишуть «−20%» без пробілу, de — «−20 %». В uk-підказці галереї — «130 %». Яке написання брати для uk? |
| `paywall.annualPerWeek` | {{perWeek}} на тиждень замість {{weekly}} | {{perWeek}} a week instead of {{weekly}} | {{perWeek}} pro Woche statt {{weekly}} | {{perWeek}} por semana em vez de {{weekly}} |  |  |
| `paywall.firstWeek` | за перший тиждень | first week | erste Woche | primeira semana |  |  |
| `paywall.perWeek` | на тиждень | a week | pro Woche | por semana |  |  |
| `paywall.perYear` | на рік | a year | pro Jahr | por ano |  |  |
| `paywall.continue` | Продовжити · {{price}} | Continue · {{price}} | Weiter · {{price}} | Continuar · {{price}} |  |  |
| `paywall.restored` | Підписку відновлено | Subscription restored | Abo wiederhergestellt | Assinatura restaurada |  |  |
| `paywall.notRestored` | Активних покупок не знайдено | No active purchases found | Keine aktiven Käufe gefunden | Nenhuma compra ativa encontrada |  |  |
| `paywall.restoreFailed` | Не вдалося перевірити покупки. Спробуй ще раз | Couldn't check your purchases. Try again | Käufe konnten nicht geprüft werden. Versuch es noch einmal | Não foi possível verificar as compras. Tente de novo |  |  |
| `paywall.failed.offline` | Немає мережі. Спробуй ще раз, коли вона з'явиться | No connection. Try again when you're back online | Keine Verbindung. Versuch es noch einmal, wenn du wieder online bist | Sem conexão. Tente de novo quando voltar a ficar online |  |  |
| `paywall.failed.notAllowed` | Покупки на цьому пристрої вимкнено | Purchases are turned off on this device | Käufe sind auf diesem Gerät deaktiviert | As compras estão desativadas neste aparelho |  |  |
| `paywall.failed.other` | Не вдалося завершити покупку. Спробуй ще раз | Couldn't complete the purchase. Try again | Der Kauf konnte nicht abgeschlossen werden. Versuch es noch einmal | Não foi possível concluir a compra. Tente de novo |  |  |
| `paywall.loadFailed` | Не вдалося завантажити ціни | Couldn't load the prices | Preise konnten nicht geladen werden | Não foi possível carregar os preços |  |  |
| `paywall.loadFailedHint` | Перевір мережу й спробуй ще раз | Check your connection and try again | Prüfe deine Verbindung und versuch es noch einmal | Verifique a conexão e tente de novo |  |  |
| `paywall.renewal` | Підписка продовжується сама, скасувати можна будь-коли в налаштуваннях магазину.  | The subscription renews automatically; cancel any time in your store settings.  | Das Abo verlängert sich automatisch und lässt sich jederzeit in den Store-Einstellungen kündigen.  | A assinatura é renovada automaticamente; cancele quando quiser nas configurações da loja.  |  | Т64: перед поданням звірити з вимогами App Store і Google Play (ціна, період, як скасувати). |
| `paywall.legalJoin` |  ·  |  ·  |  ·  |  ·  |  |  |
