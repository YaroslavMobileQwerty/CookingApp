# ASO: ніша, ключові слова, сторінки магазинів

Аналіз зроблено 09.12.2026 для першого релізу CookMore. Головний ринок — США; окремо розглянуто мови, які App Store індексує для американської вітрини, і три мови застосунку (pt-BR, de, uk).

Готові тексти для App Store лежать у [`store.config.json`](../store.config.json) (формат `eas metadata`). Цей документ пояснює, чому вони такі, і містить те, чого у файлі немає: тексти Google Play, план знімків екрана, список ключів на перевірку.

## 1. Висновок

1. **Не змагатися за «recipes» і «recipe keeper» у лоб.** У топ-10 за цими запитами — застосунки з 30–550 тисячами оцінок (ReciMe, Tasty, NYT Cooking, Recipe Keeper, Paprika). Новий застосунок без оцінок туди не потрапить місяцями.
2. **Заходити через таймери й покрокове готування.** За запитами «cooking timer», «kitchen timer», «multiple timers», «cooking assistant», «step by step cooking» у топ-10 від 7 до 9 застосунків мають менше тисячі оцінок, часто нуль. Це саме те, що CookMore робить найкраще.
3. **Ніша «кілька страв одночасно» формується просто зараз.** За 2026 рік вийшло з десяток малих застосунків про синхронізацію страв (DishSync, Pinch, prepSync, Cookbell, simmer, Sous, Yumstep, Countertop, StoveWatch). У жодного немає й сотні оцінок, лідера немає.
4. **Другий вхід — «що приготувати» й AI.** «what to cook», «whats for dinner», «fridge recipes», «ai recipe generator», «ai chef» — теж слабка конкуренція, і ці функції в CookMore є.
5. **Три англомовні набори ключів замість одного.** Американська вітрина індексує ще дев'ять локалей, крім en-US. Дві з них (es-MX і vi) у файлі заповнено англійськими ключами: це додає близько 200 символів ключових слів і дві додаткові пари «назва + підзаголовок».

## 2. Звідки дані й чого в них немає

| Джерело | Що дало |
|---|---|
| Підказки пошуку App Store (`MZSearchHints`), вітрини US, MX, BR, DE, UA | Що люди реально вводять; порядок підказок приблизно відповідає популярності |
| iTunes Search API, вітрина US, 66 запитів | Топ-10 за кожним запитом, кількість оцінок і рейтинг кожного застосунку |
| Сторінки застосунків на apps.apple.com, близько 50 конкурентів | Підзаголовки, вбудовані покупки й ціни |
| Пошук Google Play (US), 10 запитів | Хто в топі на Android |
| Відгуки App Store (RSS `customerreviews`, вітрина US), 22 конкуренти, 8 516 відгуків | На що скаржаться в оцінках 1–3 зірки: 2 745 відгуків, розбір — у розділі 3 |
| Документація Expo | Схема `store.config.json`; файл пройшов `eas metadata:lint` |

**Обмеження:**
- **Чисел популярності немає.** Apple показує їх лише в Apple Search Ads, платні ASO-сервіси — у своїх кабінетах. Порядок підказок — заміна, а не вимір. Список ключів, для яких варто зняти популярність, — у розділі 11.
- iTunes Search API близький до справжньої видачі App Store, але не тотожний їй: реклама й персоналізація в нього не входять.
- Перелік локалей американської вітрини звірено з довідкою Apple «App Store localizations» (09.12.2026): основна — English (US), додаткові — Arabic, Chinese (Simplified), Chinese (Traditional), French, Korean, Portuguese (Brazil), Russian, Spanish (Mexico), Vietnamese. Apple описує це як мови сторінки; про те, що ключі додаткових локалей індексуються в пошуку, кажуть ASO-джерела (AppTweak, MobileAction), а не Apple. Непряме підтвердження є у власних даних: запит «recetario» у вітрині US повертає Recipe Keeper і My Recipe Box, у яких цього слова в англійській назві немає.
- З тієї ж таблиці: Мексика, Бразилія, Німеччина, Корея мають додатковою мовою English (U.K.), а в Україні основна — English (U.K.), додаткові — Russian і Ukrainian. Тобто локаль en-GB — це ще один набір ключів для всіх цих країн (у США вона не працює).
- Google Play досліджено поверхово: лише назви в топі за десятьма запитами.

## 3. Ніша

### Сегменти конкурентів (App Store, США)

| Сегмент | Хто | Оцінок | Підзаголовок | Ціна |
|---|---|---|---|---|
| Медіа з рецептами | NYT Cooking | 552 599 | Easy recipes and kitchen tips | $7.99 / міс, $54.99–69.99 / рік |
| | Tasty | 433 029 | Meal Planner & Cook Book | $3.99 / міс, $34.99 / рік |
| | Bon Appétit | 99 366 | Your ultimate recipe resource | $4.99 / міс, $39.99 / рік |
| | Kitchen Stories | 22 775 | Healthy Meals & Shopping Lists | $6.99–7.99 / міс, $79.99 / рік |
| Збереження й органайзери | ReciMe | 350 930 | Grocery Lists, Prep & Cookbook | $6.99 / міс, $39.99–59.99 / рік |
| | Paprika 4 | 54 845 | Organize your recipes | разова покупка $14.99 |
| | Recipe Keeper | 31 877 | Meal planner & shopping list | разова покупка $19.99 |
| | RecipeBox | 14 087 | Organize Your Recipes | $29.99–69.99 / рік |
| | Pepper | 11 560 | Build & Share Cookbooks | $4.99 / міс, $39.99–49.99 / рік |
| | Osta | 6 835 | Cooking Organizer & Cook Book | $7.99 / міс, $49.99–59.99 / рік |
| | Crouton | 3 023 | Grocery List, Meal Planner | $1.99 / міс, $14.99–24.99 / рік |
| | Pestle | 1 885 | Save from Instagram & TikTok | $2.99 / міс, $24.99 / рік |
| | Mela | 912 | Your personal cookbook. | разова покупка $6.99 |
| «З того, що є» | SuperCook | 21 928 | Recipes that use what you have | безкоштовно |
| | Cooklist | 11 413 | Grocery List & Dinner Planner | $5.99–9.99 / міс, $49.99–59.99 / рік |
| Планування меню | mise | 6 579 | Meal Prep & Grocery Lists | $9.99 / тиж, $29.99–59.99 / рік |
| | Samsung Food | 6 506 | Meal Planner & Recipe Saver | $6.99 / міс, $59.99 / рік |
| Покрокове готування | SideChef | 1 678 | Meal planner. Dinner ideas. | $4.99 / міс, $49.99 / рік |
| | Parsnip | 428 | Be at Home in Your Kitchen | $6.99 / міс, $49.99 / рік |
| Універсальні таймери | Timer+ | 41 343 | Interval, Workouts, Pomodoro | до $69.99 |
| | MultiTimer | 15 787 | Visual countdown seconds timer | $1.99–19.99 |
| **Таймери готування й синхронізація страв** | Sous Chef – Cook Tools & Timer | 340 | Multiple Timers & Recipe Box | — |
| | StoveWatch | 75 | Cook multiple foods at once | $2.99, $24.99 |
| | Countertop | 2 | Recipes, timers, grocery lists | $5.99 / міс, $39.99 / рік |
| | DishSync | 0 | Sync dishes, finish together | $1.49 / міс, $14.99 / рік |
| | Pinch | 0 | Multiple kitchen & meal timers | $2.99 / міс, $14.99 / рік |
| | prepSync | 0 | Your meals, ready together | $2.99 |
| | simmer | 0 | Paste a recipe. Cook smarter. | $1.99 / тиж, $34.99 / рік |
| | Sous: Guided Cooking | 0 | Any recipe, one step at a time | $2.99 / міс, $19.99 / рік |
| | Yumstep | 0 | Recipes, Meal Plan & Groceries | $4.99 / міс, $29.99 / рік |
| | Cookbell | 0 | Schedule Dishes by Oven Space | — |

**Що з цього випливає:**
- Останній сегмент — прямі конкуренти CookMore, і всі вони без аудиторії. Великі гравці паралельного готування не мають: у них режим готування — це той самий список кроків на весь екран.
- Органайзери продають збереження рецептів із соцмереж. У CookMore імпорту з посилань у першій версії немає, тож у текстах його не обіцяємо й за «save recipes from TikTok» не змагаємось.
- Ціна CookMore ($2.99 на тиждень, $39.99 на рік) — посередині ринку. Річна підписка в більшості конкурентів — $30–60. Тижнева трапляється рідко (mise — $9.99, simmer — $1.99).
- Google Play: за «cooking timer» і «kitchen timer» у топі самі утиліти-таймери (Kitchen Timer, Kitchen Multi-Timer, Multi Kitchen Timer), жодна не поєднує таймери з рецептом. За «recipe keeper» і «recipe organizer» — ті самі великі органайзери, що й на iOS.

### Скарги у відгуках конкурентів (09.12.2026)

Зібрано до 500 останніх відгуків на кожен із 22 застосунків (ReciMe, Paprika, Recipe Keeper, Tasty, NYT Cooking, Kitchen Stories, SuperCook, MultiTimer, Timer+, SideChef, Crouton, Pestle, Mela, Samsung Food, Pepper, Cooklist, StoveWatch, Sous Chef, Deglaze, Osta, Bon Appétit, BigOven): 8 516 відгуків, із них 2 745 з оцінкою 1–3. Теми пораховано за ключовими словами, тож один відгук може потрапити в кілька тем, а частки — це порядок величин, не точна статистика. Bon Appétit дає 432 низькі відгуки з 500 і тягне вгору теми оплати й входу.

| Тема | Низьких відгуків | Частка | Де найбільше |
|---|---|---|---|
| Оплата: пейвол, підписка, ціна | 736 | 27 % | Bon Appétit, ReciMe, Paprika, Cooklist |
| Збої, зависання, повільність | 352 | 13 % | Bon Appétit, BigOven, Cooklist |
| Вхід і акаунт | 277 | 10 % | Bon Appétit, ReciMe, Cooklist, Tasty |
| Реклама | 242 | 9 % | Timer+, Osta, Samsung Food |
| Імпорт рецептів не працює | 240 | 9 % | Paprika, ReciMe, Cooklist, Crouton |
| Синхронізація, зниклі рецепти | 218 | 8 % | Recipe Keeper, Paprika, Mela |
| Таймери | 209 | 8 % | Timer+, MultiTimer |
| Редагування, нотатки, порції | 159 | 6 % | Cooklist, Paprika, BigOven |
| Список покупок | 150 | 5 % | Cooklist, Samsung Food |
| Режим готування, кроки, гортання | 27 | 1 % | Bon Appétit, Mela, Samsung Food |

**Утиліти-таймери (MultiTimer, Timer+, Sous Chef; 347 низьких відгуків):**
- 130 (37 %) — таймер не почули: немає звуку в беззвучному режимі, сигнал не грає на замкненому екрані чи у фоні, звучить один раз і зникає в сповіщеннях. Люди прямо порівнюють із системним будильником, який грає завжди.
- 66 (19 %) — реклама, зокрема на весь екран під час запуску таймера.
- 59 (17 %) — оплата; у Sous Chef скаржаться, що платним стало все понад два таймери.
- 72 (21 %) — «після оновлення стало гірше»: зникли віджет чи таймери на замкненому екрані, звук перенесли.
- Окремі побажання: різний звук для різних таймерів; видно, скільки часу минуло після сигналу.

**Органайзери й медіа (решта, 2 398 низьких відгуків):**
- 753 (31 %) — оплата. Найгостріше — приховані обмеження: «безкоштовний» застосунок із лімітом, про який не сказано на сторінці (у відгуках на ReciMe називають п'ять рецептів), і функції, які були безкоштовними, а стали платними (Cooklist, Osta, Paprika після переходу на підписку). 248 відгуків — саме про «вже платив» або «було безкоштовно».
- 405 (17 %) — редизайн або оновлення погіршили застосунок.
- 68 — рецепт подано як відео замість тексту (Tasty, Kitchen Stories).
- 30 — під час готування доводиться гортати між інгредієнтами й кроками; кілька людей пишуть, що через це чи через рекламу «втратили місце» й зіпсували страву.
- Про вбудований таймер у рецепті просять у Recipe Keeper і Cooklist; у Pestle таймери дублюють сповіщення й не потрапляють у Live Activity.
- Про кілька страв одночасно в низьких відгуках майже не пишуть: цієї функції в конкурентів немає, тож і скаржитись нема на що. Попит на неї видно з пошукових підказок (розділ 4), а не з відгуків.

**Що з цього взято в тексти:**

| Скарга | Що є в CookMore (джерело) | Куди додано |
|---|---|---|
| Таймер не чути в беззвучному режимі, грає один раз | Будильник грає і в беззвучному режимі та повторюється, доки не підтвердять (F4 у [F-cooking.md](06-interactions/F-cooking.md)) | Опис, блок про таймери; рекламний текст; знімок 2 |
| Не зрозуміло, який таймер спрацював | Кожен таймер підписаний, у каструлі, сковорідки, духовки й чайника свій звук | Опис; знімок 2 |
| Гортання між інгредієнтами й кроком | Інгредієнти кроку стоять на самому кроці (F2) | Опис, перший блок; знімок 1 |
| Екран гасне посеред кроку | Екран не гасне в режимі готування | Опис, блок про таймери |
| Реклама | Реклами немає ([store-submission.md](store-submission.md)) | Перший абзац опису |
| Вимагають акаунт до першого екрана | «Продовжити без акаунта» (A-entry) | Перший абзац опису |
| Приховані ліміти й ціна | Ліміт (два готування, 10 рецептів) і ціна названі в описі | Блок CookMore Pro, без змін |

**Застереження щодо будильника.** У беззвучному режимі звук грає, поки CookMore відкритий: екран у режимі готування не гасне, тож це звичайний випадок. Якщо телефон замкнули вручну, спрацьовує сповіщення, а воно підкоряється системному беззвучному режиму. Тому в текстах стоїть «With CookMore open», а не «завжди».

**Ризик для самого CookMore.** Два безкоштовні готування — жорсткий ліміт, і він викличе такі самі відгуки з однією зіркою. Що пом'якшує: ліміт і ціна вже названі на сторінці магазину; системний запит оцінки спрацьовує після другого готування, тобто до пейволу ліміту, який з'являється на початку третього. На відгуки про оплату варто відповідати в App Store Connect.

### Назва CookMore

- Точної назви «CookMore» у видачі США немає. Поруч є «GrowMore CookMore: Grow Veg» (Lifestyle, 0 оцінок), «Cook Well - Cook More at Home» (103 оцінки), «Cook More Argue Less», «Blobert: Cook More, Save Money», «CookMoi: Family Recipes».
- Запит «cookmore» App Store зараз сприймає як «cook more» і показує CHEF iQ, Traeger, ThermoMaven. Після виходу брендовий запит відійде до нас, якщо слово стоятиме в назві першим.
- Назва в магазині з уточненням («CookMore: …») унікальна, навіть якщо голе «CookMore» хтось зарезервував. Торговельні марки — за списком у [store-submission.md](store-submission.md), розділ 2.

## 4. Попит і конкуренція за запитами (США)

«Медіана» — медіана кількості оцінок у топ-10. «Слабких» — скільки застосунків у топ-10 мають менше тисячі оцінок: що більше, то легше увійти.

| Запит | Медіана | Слабких | Хто вгорі | Оцінка |
|---|---|---|---|---|
| cooking timer | 4 | 7 | Timer+, далі застосунки з 0–2 оцінками | **Головна ціль** |
| kitchen timer | 59 | 7 | Kitchen Timer – Simple Cooking (213), MultiTimer | **Головна ціль** |
| multiple timers | 101 | 7 | MultiTimer (15 787), решта дрібні | Ціль |
| multi timer | 87 | 8 | MultiTimer, решта дрібні | Ціль |
| cooking assistant | 4 | 9 | Усі з 0–21 оцінкою | **Головна ціль** |
| step by step cooking | 0 | 9 | Усі з нулем, NYT Cooking шостим | **Головна ціль** |
| step by step recipes | 7 626 | 4 | Дрібні вгорі, далі Paprika, NYT | Ціль |
| guided cooking | 4 701 | 4 | Yumstep (0), Sous (0), далі Breville, Weber | Ціль |
| hands free cooking | 641 | 5 | Нові застосунки з 0–2 оцінками | Ціль |
| what to cook | 0 | 8 | SuperCook (21 928), решта з нулем | Ціль |
| whats for dinner | 3 | 9 | Усі дрібні | Ціль |
| dinner ideas | 17 | 7 | Tasty, Cooklist, NYT, далі дрібні | Ціль |
| fridge recipes | 1 | 9 | SuperCook, решта з нулем | Ціль |
| ai recipe generator | 0 | 10 | Усі з 0–11 оцінками | Ціль |
| ai chef / ai cooking / ai recipes | 0–11 | 9–10 | Усі дрібні | Ціль |
| family recipes | 2 | 8 | Усі дрібні, Tasty п'ятим | Ціль |
| recipe notebook / recipe notes | 7–101 | 7–8 | Дрібні; Pepper, Cook'n нижче | Ціль (зошит) |
| sous chef | 9 | 9 | Усі дрібні | Ціль |
| learn to cook | 6 | 7 | Parsnip (428), Zest | Можна |
| easy recipes | 4 | 6 | Tasty, Kitchen Stories + дрібні | Можна |
| recipe generator | 39 | 6 | SuperCook, Tasty, ReciMe + дрібні | Можна |
| recipe book | 669 | 5 | Recipe Keeper, Tasty + дрібні | На виріст |
| recipe manager | 2 911 | 3 | Mela, Paprika, Crouton | На виріст |
| cookbook | 2 060 | 4 | Recipe Keeper, Tasty | На виріст |
| recipe saver / recipe box | 1 243–2 100 | 3–5 | ReciMe, RecipeBox, Recipe Keeper | На виріст |
| recipe keeper / recipe organizer | 7 676 | 2–4 | Recipe Keeper, ReciMe, Paprika | Не зараз |
| recipes / recipe app / cooking app | 27 000–61 000 | 0–1 | Tasty, NYT, ReciMe | Не зараз |
| meal planner / meal prep | 8 230–52 853 | 2–3 | mise, MealPrepPro, HelloFresh | Не наше: планування меню — у версії 2 |
| grocery list / shopping list | 10 394–19 727 | 0–1 | AnyList, OurGroceries, Bring! | Не зараз; слова беремо заради довгих фраз |
| cooking / cook / cooking mode | — | — | Самі ігри | Обходити: намір інший |

**Чого уникати.** Голі «cooking» і «cook» ведуть на ігри (Cooking Fever, Cooking Mama), тому ці слова корисні лише в складі фраз. «Parallel cooking» і «cook multiple dishes» теж показують ігри: люди так не шукають, тож у текстах пояснюємо ідею через таймери й «ready together», а не через слово «parallel».

## 5. Позиціювання на сторінці

Одне речення: **покроковий помічник у готуванні, у якому всі таймери йдуть одночасно**.

Порядок аргументів у назві, знімках і описі:
1. Таймери й один крок на екрані (унікальне, слабка конкуренція).
2. До трьох страв разом (унікальне).
3. Зошит: рецепт під себе (відрізняє від органайзерів).
4. «Що приготувати» з продуктів і фото холодильника, AI-рецепт.
5. Список покупок і спільнота (очікувана база, не аргумент).

## 6. Локалі

**Американська вітрина індексує ключі з десяти локалей:** en-US (основна), es-MX, pt-BR, fr-FR, ru, zh-Hans, zh-Hant, ko, vi, ar-SA. Ключі з різних локалей у фрази не склеюються: «kitchen» з однієї й «timer» з іншої не дадуть «kitchen timer». Тому кожен набір самодостатній.

| Локаль | Що в ній | Навіщо |
|---|---|---|
| en-US | Англійська, основний набір | США й усі країни без власної локалі |
| es-MX | **Англійська**, другий набір ключів | Ще 100 символів ключів і друга пара «назва + підзаголовок» для США |
| vi | **Англійська**, третій набір ключів | Те саме: довгий хвіст («recipes by ingredients», «healthy recipes», «leftover») |
| pt-BR | Португальська | Бразилія; ключі індексуються й у США |
| de-DE | Німецька | Німеччина, Австрія, Швейцарія |
| uk | Українська | Україна |

**Про es-MX і vi англійською.** Застосунок іспанською й в'єтнамською не перекладено, тож люди в Мексиці чи В'єтнамі й так бачили б англійську сторінку з en-US. Втрати немає, а США отримують додаткові ключі. Це поширений прийом; ризик — рецензент може зауважити, що текст локалі не тією мовою. Тоді блок `vi` чи `es-MX` просто видаляється з файлу. Якщо хочете обережніше, почніть лише з es-MX.

**Іспанська по-справжньому — наступний крок, не зараз.** У США близько 40 мільйонів іспаномовних, а в мексиканській вітрині за «temporizador de cocina», «recetario», «qué cocinar» конкуренція теж слабка. Але вести іспаномовних на застосунок без іспанської — це погана конверсія й одиничні низькі оцінки. Рекомендація: додати в застосунок іспанську (п'ята мова), і тоді замінити es-MX на набір нижче, а англійський набір із es-MX перенести в іншу вільну локаль (ko або zh-Hant).

| Поле | es-MX іспанською (запас) |
|---|---|
| Назва | CookMore: Recetas de Cocina |
| Підзаголовок | Temporizador paso a paso e IA |
| Ключі | `recetario,libro,lista,compras,super,cocinar,fáciles,qué,hoy,ingredientes,guardar,saludables,cena` |

**Пізніше:** en-GB (Велика Британія, Австралія: «hob», «mince», «grill» замість «stovetop», «ground beef», «broiler»), fr-CA і fr-FR — разом із французькою мовою застосунку, яка стоїть у планах після релізу.

## 7. App Store: назви, підзаголовки, ключі

Описи й рекламний текст — у `store.config.json`. Правила, за якими складено набори: слова з назви й підзаголовка в ключах не повторюються; однина замість множини; без пробілів після ком; без назв конкурентів (Apple за це відхиляє).

### en-US

| Поле | Текст | Символів |
|---|---|---|
| Назва | CookMore: Recipe Cooking Timer | 30 |
| Підзаголовок | Step-by-Step Kitchen Assistant | 30 |
| Ключі | `multiple,meal,dinner,ideas,cookbook,ai,chef,generator,fridge,grocery,list,easy,sous,cook,book,what` | 98 |

Фрази, які складаються: cooking timer, kitchen timer, recipe timer, meal timer, multiple timers, cooking assistant, kitchen assistant, ai cooking assistant, step by step cooking, step by step recipes, ai recipe generator, ai chef, ai recipes, dinner ideas, meal ideas, recipe ideas, fridge recipes, easy recipes, what to cook, sous chef, recipe book, cookbook, grocery list.

### es-MX (англійською)

| Поле | Текст | Символів |
|---|---|---|
| Назва | CookMore: Kitchen Multi Timer | 29 |
| Підзаголовок | Guided Cooking, Recipe Keeper | 29 |
| Ключі | `hands,free,organizer,manager,saver,box,pantry,family,notes,notebook,learn,cook,roast,dinner,whats` | 97 |

Фрази: kitchen timer (точна, у назві), multi timer, guided cooking, hands free cooking, recipe keeper, recipe organizer, recipe manager, recipe saver, recipe box, pantry recipes, family recipes, recipe notes, recipe notebook, learn to cook, roast timer, dinner timer, whats for dinner.

### vi (англійською)

| Поле | Текст | Символів |
|---|---|---|
| Назва | CookMore: AI Cooking & Recipes | 30 |
| Підзаголовок | What to Cook from Your Fridge | 29 |
| Ключі | `ingredients,by,scanner,photo,maker,healthy,quick,homemade,leftover,helper,coach,companion,weeknight` | 99 |

Фрази: ai cooking, ai recipes, what to cook, fridge recipes, recipes by ingredients, recipe scanner, recipe maker, ai recipe maker, healthy recipes, quick recipes, homemade recipes, leftover recipes, cooking helper, cooking coach, cooking companion.

### pt-BR

Підказки бразильської вітрини: «receitas», «livro de receitas», «caderno de receitas», «timer de cozinha», «timer de cozinha múltiplo», «cronômetro cozinha múltiplo», «lista de compras», «o que cozinhar», «receitas fáceis», «receitas ia». «Caderno de receitas» збігається з нашим «Зошитом».

| Поле | Текст | Символів |
|---|---|---|
| Назва | CookMore: Timer de Cozinha | 26 |
| Підзаголовок | Receitas passo a passo com IA | 29 |
| Ключі | `caderno,livro,lista,compras,cozinhar,fáceis,cronômetro,múltiplo,geladeira,ingredientes,jantar,chef` | 98 |

### de-DE

Підказки німецької вітрини: «rezepte», «rezepte speichern», «rezeptbuch», «kochbuch», «kochen lernen», «küchentimer», «küchentimer: mehrere timer», «eieruhr», «einkaufsliste», «was koche ich heute», «rezepte nach zutaten», «einfache rezepte», «ki rezepte». Складені слова німецькою не діляться: «Küchentimer» не дає «timer», тому «timer» стоїть у ключах окремо.

| Поле | Текст | Символів |
|---|---|---|
| Назва | CookMore: Küchentimer, Rezepte | 30 |
| Підзаголовок | Schritt für Schritt kochen, KI | 30 |
| Ключі | `rezeptbuch,kochbuch,einkaufsliste,timer,mehrere,eieruhr,zutaten,einfache,heute,koche,was,ich,lernen` | 99 |

### uk

Підказки української вітрини: «рецепти», «прості рецепти», «мої рецепти», «кулінарна книга», «книга рецептів», «що приготувати», «кухонний таймер», «список покупок». Попит невеликий і конкуренції майже немає. Відмінки Apple для української зводить погано, тому слова стоять у тій формі, у якій їх вводять.

| Поле | Текст | Символів |
|---|---|---|
| Назва | CookMore: рецепти, таймер | 25 |
| Підзаголовок | Готуй крок за кроком із AI | 26 |
| Ключі | `кухонний,список,покупок,що,приготувати,книга,рецептів,кулінарна,прості,мої,готування,страви,вечеря` | 98 |

### Рекламний текст (до 170 символів)

| Мова | Текст |
|---|---|
| en | Three things on the stove? One step on screen, every timer running, and an alarm you hear even on silent, so dinner is ready all at once. |
| pt-BR | Três panelas no fogo? Um passo na tela, todos os timers rodando e um alarme que toca até no silencioso, para tudo ficar pronto junto. |
| de | Drei Töpfe auf dem Herd? Ein Schritt im Blick, alle Timer laufen, und der Alarm klingelt auch im Lautlos-Modus. So wird alles gleichzeitig fertig. |
| uk | Три каструлі на плиті? Один крок на екрані, усі таймери йдуть, а будильник чути навіть у беззвучному режимі. Усе готове одночасно. |

Це поле не індексується й міняється без нової версії: тут зручно писати сезонне («Thanksgiving dinner with five timers»).

## 8. Google Play

`eas metadata` працює лише з App Store. Тексти нижче після вичитки можна перенести в `scripts/stores/listing.json` (поля `name`, `shortDescription`, `fullDescription`) — [store-submission.md](store-submission.md), розділ 7.

У Google Play ключів окремим полем немає: індексуються назва, короткий і повний опис. Тому головні фрази в повному описі повторюються по три–п'ять разів у природних реченнях.

| Мова | Назва (30) | Короткий опис (80) |
|---|---|---|
| en-US | CookMore: Recipe Cooking Timer | Step-by-step recipes with multiple kitchen timers. Cook several dishes at once. |
| pt-BR | CookMore: Receitas e Timer | Receitas passo a passo com vários timers de cozinha. Faça vários pratos juntos. |
| de-DE | CookMore: Küchentimer, Rezepte | Rezepte Schritt für Schritt mit mehreren Küchentimern. Koche alles gleichzeitig. |
| uk | CookMore: рецепти й таймери | Покрокові рецепти з кількома таймерами. Готуй кілька страв одночасно. |

### Повний опис, en-US

```
CookMore is a step-by-step cooking assistant with multiple kitchen timers. Follow a recipe one step at a time, run a cooking timer for every pot and pan, and cook several dishes at once so everything is ready together. No ads, and no account needed to start.

ONE STEP ON SCREEN, EVERY TIMER RUNNING
• Each recipe is laid out in lanes: pot, pan, oven, cutting board.
• You see one step at a time, in type large enough to read from across the kitchen.
• The ingredients for the step are on the step. No scrolling back up to the list.
• Start a cooking timer and it moves to a pinned block at the top and keeps counting while you get on with the next step.
• Run multiple timers at once. Each kitchen timer says what it is for, so you always know which one just went off.

UP TO THREE DISHES IN ONE GO
• Main, side and salad in a single cooking session, each in its own color.
• CookMore lines the steps up and tells you what to do next and when.

TIMERS YOU WON'T MISS
• With CookMore open, the alarm sounds even when your phone is on silent and repeats until you tap it.
• Pot, pan, oven and kettle each have their own sound.
• The screen stays on while you cook.
• An ongoing notification shows every running cooking timer with a live countdown, even when the app is in the background.
• A notification when time is up, with one tap to add a minute.
• Cooking mode works without an internet connection.

MAKE ANY RECIPE YOURS
• Edit a recipe like a family notebook: cross out a line, add an ingredient, leave a note in the margin. The original stays next to your version.
• Write your own step-by-step recipes and let AI sort the steps into lanes.
• Keep everything in your recipe book and group it into collections.

NOT SURE WHAT TO COOK?
• Pick the ingredients you have at home, or take a photo of your fridge, and get recipes that fit.
• Filter by diet, allergens, cuisine and the cookware you own.
• Describe what you feel like and the AI recipe generator writes a step-by-step recipe for you.

ONE SHOPPING LIST
• Add one recipe or several: matching ingredients merge and quantities add up.
• The grocery list is sorted by aisle.

COOK WITH OTHERS
• Share your recipes, add friends, ask questions and post a photo of what you cooked.

Available in English, German, Portuguese (Brazil) and Ukrainian.

COOKMORE PRO
CookMore is free to try: two cooking sessions and up to 10 recipes in your book. CookMore Pro unlocks unlimited cooking, all AI features (daily limits apply), an unlimited recipe book and shopping lists from several recipes.

CookMore Pro is an auto-renewing subscription, weekly or yearly. The price is shown in the app before you buy. You can manage or cancel it in Google Play under Payments & subscriptions.
```

### Повний опис, pt-BR, de-DE, uk

Береться опис цієї мови з `store.config.json` із трьома замінами.

**1. Перший абзац** (додає ключові фрази на початок):

| Мова | Текст |
|---|---|
| pt-BR | O CookMore é um assistente de cozinha com receitas passo a passo e vários timers de cozinha. Siga a receita um passo por vez, ligue um timer para cada panela e faça vários pratos ao mesmo tempo, para tudo ficar pronto junto. Sem anúncios, e você começa sem criar conta. |
| de-DE | CookMore ist ein Kochassistent mit Rezepten Schritt für Schritt und mehreren Küchentimern. Folge dem Rezept Schritt für Schritt, starte für jeden Topf einen Timer und koche mehrere Gerichte gleichzeitig, damit alles zusammen fertig wird. Ohne Werbung, und zum Start brauchst du kein Konto. |
| uk | CookMore — помічник у готуванні з покроковими рецептами й кількома кухонними таймерами. Іди за рецептом крок за кроком, запускай таймер на кожну каструлю й готуй кілька страв одночасно, щоб усе було готове разом. Без реклами, і почати можна без акаунта. |

**2. Рядок про Live Activity** (його на Android немає) замінити на:

| Мова | Текст |
|---|---|
| pt-BR | • Uma notificação fixa mostra todos os timers em andamento, com contagem regressiva, mesmo com o app em segundo plano. |
| de-DE | • Eine dauerhafte Mitteilung zeigt alle laufenden Timer mit Countdown, auch wenn die App im Hintergrund ist. |
| uk | • Постійне сповіщення показує всі таймери, що йдуть, зі зворотним відліком, навіть коли застосунок у фоні. |

**3. Останній абзац про підписку й два рядки посилань** замінити на:

| Мова | Текст |
|---|---|
| pt-BR | O CookMore Pro é uma assinatura com renovação automática, semanal ou anual. O preço aparece no app antes da compra. Você pode gerenciar ou cancelar a assinatura no Google Play, em Pagamentos e assinaturas. |
| de-DE | CookMore Pro ist ein Abo mit automatischer Verlängerung, wöchentlich oder jährlich. Den Preis siehst du in der App vor dem Kauf. Verwalten oder kündigen kannst du es bei Google Play unter „Zahlungen und Abos“. |
| uk | CookMore Pro — підписка з автоматичним продовженням, тижнева або річна. Ціну видно в застосунку перед покупкою. Керувати підпискою й скасувати її можна в Google Play, у розділі «Платежі та підписки». |

**Банер 1024 × 500:** кадр із трьома круглими таймерами над кроком, ліворуч напис «One step. Every timer.» (pt: «Um passo. Todos os timers.», de: «Ein Schritt. Alle Timer.», uk: «Один крок. Усі таймери.»).

## 9. Знімки екрана

iPhone 6,9″ (1320 × 2868), вісім знімків; для Google Play — ті самі, крім четвертого. У пошуку App Store видно перші три, тому вони несуть головну ідею. За спостереженнями ASO-аналітиків (Appfigures, 2025), App Store розпізнає текст на знімках і враховує його в пошуку; Apple цього не підтверджувала. Тому в заголовках стоять ключові фрази, а не гасла.

Вигляд: заголовок угорі великим шрифтом (до п'яти слів), під ним рядок пояснення, нижче — екран застосунку на папері зошита, як у застосунку. Демо-рецепт — паста болоньєзе з онбордингу (таймери «pasta», «mince», «onion»).

| # | Екран | Що в кадрі |
|---|---|---|
| 1 | F2 · Готування | Крок «Brown the mince» з чипами його інгредієнтів, угорі блок із трьома таймерами, що йдуть |
| 2 | F2 з розгорнутим блоком або F3 | Круглі таймери великим планом, кожен підписаний, один спрацював і чекає підтвердження («пора зняти») |
| 3 | F1 · Підготовка | Три страви в одній сесії, кожна своїм кольором |
| 4 | Замкнений екран iPhone | Live Activity з двома таймерами, Dynamic Island. Для Google Play — шторка з постійним сповіщенням |
| 5 | E8 · Зошит | Закреслений рядок, дописаний інгредієнт, нотатка на полях |
| 6 | C3 і C4 | Вибір продуктів і кнопка «Сфотографувати», нижче знайдені рецепти |
| 7 | E6 · AI-генерація | Запит «something quick with chicken and rice» і готовий рецепт із кроками |
| 8 | G1 · Список покупок | Список із двох рецептів, згрупований за відділами |

### Тексти на знімках

| # | English | Português (BR) |
|---|---|---|
| 1 | **Cook everything at once** · One step with its ingredients, multiple cooking timers running | **Cozinhe tudo ao mesmo tempo** · Um passo com seus ingredientes, vários timers de cozinha rodando |
| 2 | **Kitchen timers you won't miss** · Labeled, heard even on silent, ringing until you tap | **Timers que você não perde** · Com nome, tocam até no silencioso, até você confirmar |
| 3 | **Three dishes, ready together** · Main, side and salad in one session | **Três pratos prontos juntos** · Principal, acompanhamento e salada em uma sessão |
| 4 | **Timers on your Lock Screen** · Live Activity and Dynamic Island | **Timers na Tela Bloqueada** · Atividade ao Vivo e Dynamic Island |
| 5 | **Make any recipe yours** · Cross out, add, leave a note | **A receita do seu jeito** · Risque, acrescente, anote na margem |
| 6 | **What to cook tonight?** · Pick what you have or snap your fridge | **O que cozinhar hoje?** · Escolha o que tem em casa ou fotografe a geladeira |
| 7 | **AI recipe generator** · Describe a dish, get a step-by-step recipe | **Receitas com IA** · Descreva o prato e receba o passo a passo |
| 8 | **One grocery list** · Several recipes, ingredients merged | **Uma lista de compras** · Várias receitas, ingredientes somados |

| # | Deutsch | Українська |
|---|---|---|
| 1 | **Alles gleichzeitig kochen** · Ein Schritt mit seinen Zutaten, mehrere Küchentimer laufen | **Готуй усе одночасно** · Один крок з інгредієнтами, кілька таймерів ідуть |
| 2 | **Timer, die du nicht überhörst** · Beschriftet, auch im Lautlos-Modus, bis du bestätigst | **Таймер, який не пропустиш** · Підписаний, грає і в беззвучному, доки не підтвердиш |
| 3 | **Drei Gerichte, zusammen fertig** · Hauptgericht, Beilage und Salat in einer Sitzung | **Три страви, готові разом** · Основна, гарнір і салат в одному готуванні |
| 4 | **Timer auf dem Sperrbildschirm** · Live-Aktivität und Dynamic Island | **Таймери на замкненому екрані** · Live Activity й Dynamic Island |
| 5 | **Mach jedes Rezept zu deinem** · Streichen, ergänzen, Notiz am Rand | **Рецепт під себе** · Закресли, допиши, залиш нотатку |
| 6 | **Was koche ich heute?** · Wähle, was da ist, oder fotografiere den Kühlschrank | **Що приготувати сьогодні?** · Обери, що є вдома, або сфотографуй холодильник |
| 7 | **Rezepte von der KI** · Beschreib dein Gericht, bekomm es Schritt für Schritt | **Рецепт від AI** · Опиши страву — отримай кроки |
| 8 | **Eine Einkaufsliste** · Mehrere Rezepte, Zutaten zusammengefasst | **Один список покупок** · Кілька рецептів, продукти складено |

Четвертий знімок для Google Play: «Timers in your notifications · A live countdown for every pot» (pt: «Timers nas notificações · Contagem regressiva para cada panela», de: «Timer in den Mitteilungen · Countdown für jeden Topf», uk: «Таймери у сповіщеннях · Відлік для кожної каструлі»).

Заголовки знімків 1 і 2 змінено 09.12.2026 за відгуками конкурентів (розділ 3): головна скарга на таймери — сигнал не почули, головна скарга на режим готування — гортання між інгредієнтами й кроком.

Локалі es-MX і vi власних знімків не потребують: App Store покаже знімки основної мови.

**Відео (необов'язково, 15–25 секунд):** запуск таймера, він злітає в блок угорі, наступний крок, другий таймер, один спрацьовує. Це єдине, що знімок не передає, і саме це відрізняє CookMore від конкурентів.

## 10. Що ще впливає на видачу

Це рекомендації. Те, що змінює поведінку застосунку, спершу погоджується й описується в `docs/06-interactions/`.

1. **Оцінки — головне обмеження на старті.** У прямих конкурентів їх 0–75, тож навіть 50–100 оцінок із середнім 4,7 виведуть CookMore в топ-3 за «cooking timer». Системний запит оцінки зроблено 09.12.2026: на F7 після «Готово», коли завершених готувань стало 2, 5 і 10; не показується, якщо страві на цьому F7 поставили 1–3 зірки або цим тапом відкривається пейвол (рядок F7 у [F-cooking.md](06-interactions/F-cooking.md)). Чи показати вікно, вирішує магазин; на справжньому пристрої не перевірено.
2. **Власні сторінки продукту (Custom Product Pages).** Дві: «Таймери» (знімки 1–4 першими) для запитів про таймери й «Що приготувати» (знімки 6–7 першими) для запитів про холодильник і AI. App Store Connect дозволяє прив'язати таку сторінку до ключових слів.
3. **Apple Search Ads.** Навіть із бюджетом $5–10 на день кампанія на «cooking timer», «kitchen timer», «multiple timers» дасть перші встановлення за потрібними запитами, а це прискорює органічне ранжування. У кабінеті Search Ads видно популярність кожного ключа — це безкоштовна заміна платним ASO-сервісам.
4. **Події в застосунку (In-App Events).** День подяки й Різдво — пік запитів про таймери й кілька страв одночасно. Подія «Thanksgiving dinner: every dish on time» з добіркою рецептів потрапляє в пошук окремою карткою.
5. **Сторінки на власному домені.** Зараз підтримка й політика лежать на `…/sleepTherapySite/…`. Рецензента це не зупинить, але адреса чужого продукту на сторінці застосунку про готування виглядає дивно. Варто завести сторінку CookMore й додати `marketingUrl`.
6. **Перегляд ключів через 3–4 тижні після виходу.** Слова, за якими застосунок не увійшов у топ-50, міняються на нові; ті, де він у топ-10, переносяться в назву чи підзаголовок.

## 11. Що зняти в ASO-інструменті

Для вітрини US: популярність (або обсяг) і складність. Якщо за якимось із головних ключів популярність близька до нуля — напишіть, перескладу набори.

```
cooking timer, kitchen timer, multiple timers, multi timer, recipe timer, meal timer, egg timer, roast timer,
cooking assistant, kitchen assistant, ai cooking assistant, sous chef,
step by step recipes, step by step cooking, guided cooking, hands free cooking, cook mode,
what to cook, whats for dinner, dinner ideas, meal ideas, recipe ideas,
fridge recipes, pantry recipes, recipes by ingredients, leftover recipes,
ai recipe generator, ai recipes, ai chef, ai cooking, recipe generator, recipe maker, recipe scanner,
recipe notebook, recipe notes, family recipes, recipe book, cookbook, my recipes,
recipe keeper, recipe organizer, recipe manager, recipe saver, recipe box,
easy recipes, healthy recipes, quick recipes, learn to cook,
grocery list, shopping list, recipe shopping list
```

Додатково корисно:
- ключі, за якими ранжуються ReciMe, Recipe Keeper, Paprika, SuperCook, MultiTimer, SideChef, Kitchen Stories (звіт «ключі конкурента»): там знайдуться слова, яких у підказках не видно;
- те саме для BR («timer de cozinha», «caderno de receitas», «receitas fáceis», «o que cozinhar») і DE («küchentimer», «rezeptbuch», «rezepte speichern», «was koche ich heute»);
- якщо інструмент показує дані Google Play — популярність «cooking timer», «kitchen timer», «recipe app» для Android у США.

## 12. Як залити

`store.config.json` лежить у корені, де його шукає EAS; `eas metadata:lint` файл приймає.

```bash
eas metadata:lint
```

```bash
eas metadata:push
```

Перед першим `push`:
1. Запис застосунку в App Store Connect уже створено ([store-submission.md](store-submission.md), 3.1), версія 1.0 у стані «Prepare for Submission».
2. Тексти вичитано носіями: португальську й німецьку писав агент.
3. У файлі немає `copyright`, `advisory` (вікова категорія) і `review` (контакти рецензента): їх заповнює `npm run stores`. Після `eas metadata:push` перевірте в App Store Connect, що Age Rating лишився 13+; якщо ні — ще раз `npm run stores -- apple --apply`. Як EAS поводиться з відсутнім `advisory`, проти справжнього магазину не перевірено.
4. Тексти App Store мають одне джерело — `store.config.json`. У `scripts/stores/listing.json` кладіть лише поля Google Play, інакше два інструменти перезаписуватимуть одне одного.

**Не перевірено:**
- `eas metadata:push` проти справжнього запису (у агента немає доступу до App Store Connect);
- Live Activity на справжньому iPhone (план 5.2) — а вона стоїть в описі й на четвертому знімку. Якщо до релізу не запрацює, рядок з опису й знімок треба прибрати;
- ціни в англійському описі ($2.99, $0.99, $39.99) мають збігатися з тим, що заведено в App Store Connect на день подання.
