# 08 · Структура проєкту

Як влаштований код: шари, папки, іменування, де що лежить. Короткі версії цих правил для агентів — у `.cursor/rules/` (див. [AGENTS.md](../AGENTS.md)).

Версії бібліотек фіксуємо на момент створення проєкту (остання стабільна Expo SDK, New Architecture, TypeScript strict). Тут — структура, а не номери версій.

## Корінь

```
CookingApp/
├─ AGENTS.md                  інструкції для агентів (вхідна точка)
├─ CLAUDE.md                  підключає AGENTS.md для Claude Code
├─ .cursor/rules/             правила по темах
├─ app.config.ts              конфігурація Expo; єдине місце для назви, bundle id, плагінів
├─ package.json
├─ index.ts                   вхід: налаштовує Unistyles, потім запускає Expo Router
├─ tsconfig.json              strict, аліаси ~/… (їх читають і Metro, і jest-expo)
├─ metro.config.js            withUnistylesConfig — Unistyles 3.9 налаштовується тут, а не плагіном Babel
├─ eslint.config.js · .prettierrc
├─ jest.config.js · jest/setup.ts   пресет jest-expo, моки Unistyles
├─ assets/
│  ├─ sounds/                 будильники, нагадування
│  ├─ animations/             анімації процесів (SVG + Reanimated)
│  ├─ video/                  відео на тлі A1 (welcome.mp4, без звуку)
│  ├─ live-activity/icons/    шари іконок процесів для Live Activity (генерує scripts/live-activity/build-icons.mjs)
│  └─ images/                 іконка, splash, ілюстрації
├─ plugins/                   config plugins — єдиний спосіб змінити нативну частину
├─ eas.json                   профілі збірок EAS: development, preview, production
├─ firebase.json              налаштування Firebase: збір вимкнено, доки застосунок не ввімкне його в release-збірці
├─ firebase/                  google-services.json і GoogleService-Info.plist — поза git
├─ targets/                   віджет і Live Activity (якщо нативним target)
├─ .maestro/                  наскрізні сценарії Maestro (`npm run e2e`); subflows/ — спільні частини
├─ scripts/                   службові скрипти (docs/build-event-catalog.mjs; supabase/check-rls.mjs — перевірка RLS; supabase/build-function-imports.mjs — import map серверних функцій (`npm run functions:imports` перевіряє); recipe-base/ — конвеєр бази рецептів (`npm run recipe-base`, TypeScript у Node через `run.mjs` і `hooks.mjs`; `catalog/products.json` — довідник продуктів; `work/` — стан прогону, поза git); data/build-translation-index.mjs — індекс перекладів еталонних рецептів; live-activity/build-icons.mjs — шари іконок процесів для Live Activity з `src/widgets/ProcessIcon/icons.ts`)
├─ supabase/                  migrations/ (міграції, застосовуються до проєкту через Supabase MCP), tests/ (SQL-перевірки RLS і лімітів AI, що завжди відкочуються), functions/ (edge functions: `ai/` — серверний модуль AI: `parallelize.ts`, `generate.ts`, `translate.ts` — запити до моделі з перевіркою й повтором; `handler.ts` без Deno, тому тестується в jest; `deno.json` генерує скрипт; `revenuecat/` — вебхук RevenueCat, що пише підписку; `moderation/` — автоперевірка рецепта перед публікацією; `report-notify/` — лист команді про нову скаргу; `ai/model.ts` — спільна частина постачальника моделі без схем рецепта; `ai/remoteModels.ts` — справжні постачальники OpenAI і Gemini через `fetch`)
├─ docs/                      ця документація
└─ src/
```

`ios/` та `android/` генерує `expo prebuild`; вони в `.gitignore`, руками їх не правимо.

## Шари

```
app  →  screens  →  widgets  →  shared
                 ↘     ↓      ↙
                    domain
```

Імпорти йдуть лише зліва направо й униз. Ніколи вгору, ніколи вбік: екран не імпортує інший екран, віджет не імпортує екран.

| Шар | Що тут | Чого тут немає |
|---|---|---|
| `src/app` | Файли маршрутів Expo Router і макети (`_layout.tsx`). Кожен файл — кілька рядків: імпортує екран і віддає його | Логіки, стилів, запитів |
| `src/screens` | Один екран — одна папка, згруповані за розділами. Збирає віджети, читає стори й запити, обробляє натискання, шле івенти | Перевикористовуваних блоків |
| `src/widgets` | Складені блоки, які читають стори чи доменні дані й використовуються на двох і більше екранах | Навігації (`router.push`) — лише колбеки |
| `src/shared` | UI-набір, стори, сервіси, api, конфіг, хуки, утиліти, переклади | Знань про конкретні екрани |
| `src/domain` | Чиста логіка продукту на TypeScript: модель рецепта, планувальник, машина станів готування, злиття покупок, правки зошита, одиниці | React, React Native, мережі, сховища, часу «зараз» (час передається аргументом) |

`domain` можуть імпортувати всі шари; сам він не імпортує нічого з проєкту. Шару `features` немає.

## Дерево `src`

```
src/
├─ app/                              МАРШРУТИ (Expo Router)
│  ├─ _layout.tsx                    провайдери, шрифти, слухач screen_viewed, відновлення сесії
│  ├─ +not-found.tsx
│  ├─ (entry)/
│  │  ├─ _layout.tsx
│  │  ├─ welcome.tsx                 A1
│  │  ├─ onboarding.tsx              A2
│  │  ├─ tastes.tsx                  A3 (також режим редагування з I5)
│  │  └─ sign-in.tsx                 A4
│  ├─ (tabs)/
│  │  ├─ _layout.tsx                 нижня панель + міні-панель готування F8 (екран Navigation/TabsLayout)
│  │  ├─ index.tsx                   B1
│  │  ├─ search.tsx                  C1
│  │  ├─ book.tsx                    H1
│  │  ├─ shopping.tsx                G1
│  │  └─ profile.tsx                 I1
│  ├─ discover/
│  │  ├─ index.tsx                   C3
│  │  ├─ photo.tsx                   C4
│  │  └─ results.tsx                 C5
│  ├─ recipe/[id]/
│  │  ├─ index.tsx                   D1
│  │  ├─ comments.tsx                D3
│  │  ├─ photos.tsx                  D4
│  │  └─ notebook.tsx                E8
│  ├─ editor/[id]/
│  │  ├─ basics.tsx                  E2
│  │  ├─ ingredients.tsx             E3
│  │  └─ steps.tsx                   E4
│  ├─ import.tsx                     E5
│  ├─ generate.tsx                   E6
│  ├─ review/[draftId].tsx           E7
│  ├─ cook/
│  │  ├─ prep/[recipeId].tsx         F1
│  │  └─ [sessionId]/
│  │     ├─ index.tsx                F2
│  │     └─ finish.tsx               F7
│  ├─ shopping/add-recipes.tsx       G2
│  ├─ book/
│  │  ├─ collection/[id].tsx         H2
│  │  └─ history.tsx                 H3
│  ├─ profile/edit.tsx               I1, редагування профілю
│  ├─ user/[id].tsx                  I2 (`?invite=<token>` — посилання-запрошення)
│  ├─ friends.tsx                    I3
│  ├─ notifications.tsx              I4
│  ├─ settings/[section].tsx         I5: екрани груп налаштувань з I1 (`account`, `cooking`, `notifications`, `general`, `delete-account`, `blocked`)
│  ├─ paywall.tsx                    J1
│  └─ dev/kit.tsx                    галерея UI-набору, лише при APP_ENV=development (план 0.2)
│
├─ screens/                          ЕКРАНИ
│  ├─ EntryScreens/      Welcome · Onboarding · Tastes · SignIn
│  ├─ TodayTab/          Home
│  ├─ DevScreens/        KitGallery (службова, у бойовій збірці перекидає на головну)
│  ├─ Navigation/        TabsLayout (вкладки під скляною панеллю, івенти вкладок) · RootSheets (A4, A5 і I6 шторками, один раз під кореневим стеком; `sections/Report` — скарга й підтвердження блокування)
│  ├─ SearchTab/         Search · DiscoverEntry · DiscoverProducts · DiscoverMood · DiscoverPhoto · DiscoverResults
│  ├─ RecipeScreens/     Recipe · Comments · CookedPhotos · Notebook
│  ├─ EditorScreens/     EditorBasics · EditorIngredients · EditorSteps · Import · Generate · Review
│  ├─ CookingScreens/    CookingPrep · Cooking · CookingFinish
│  ├─ ShoppingTab/       ShoppingList · ShoppingAddRecipes
│  ├─ BookTab/           Book · Collection · CookingHistory
│  ├─ PeopleScreens/     Profile · UserProfile · Friends · Notifications · Settings
│  └─ SystemScreens/     Paywall · NotFound · UpdateRequired
│
├─ widgets/                          СКЛАДЕНІ БЛОКИ
│  ├─ RecipeCard/
│  ├─ PlusButton/                    синя кругла «+», що додає на екрані під нею: продукт на G1, страву на F1; місце задає екран
│  ├─ TabBar/                        скляна нижня панель (вигляд; переходи й івенти — у TabsLayout)
│  ├─ ScreenPlaceholder/             заглушка з кодом екрана, доки екран не зроблено (план 0.5)
│  ├─ TimersBlock/                   блок таймерів F2 (згорнутий і розгорнутий)
│  ├─ TimerCard/ · TimerChip/        круглий таймер і «таблетка»
│  ├─ ProcessIcon/ · ProcessAnimation/
│  ├─ CookingMiniPanel/              F8 (на вкладках; той самий вигляд — у картці «готуєш зараз» на B1)
│  ├─ RecipePlanTimeline/            шкала доріжок (E4, E7, F1, F5)
│  ├─ RecipeCreateSheet/             E1 «Новий рецепт»: самому, за посиланням, з AI, «Продовжити чернетку»
│  ├─ EditorHeader/                  шапка E2–E4: назад, назва кроку, крапки прогресу, «×»
│  ├─ EditorCloseSheet/              «×» у редакторі: зберегти чернетку, видалити (з підтвердженням), продовжити
│  ├─ PhotoPickSheet/                камера чи галерея; «Замінити» / «Прибрати», коли фото вже є (E2, E4)
│  ├─ SortableList/                  список із перетягуванням за ручку й діями доступності «вище / нижче» (E3, E4)
│  ├─ UnitSheet/                     шторка одиниць інгредієнта (E3, E8)
│  ├─ SwipeToDelete/                 рядок, що видаляється свайпом уліво, з дією доступності «Видалити» (E3, E4)
│  ├─ AddRecipeSheet/                «Додати страву» / «Почати готування»: вибір рецепта (F1, B1)
│  ├─ CookingConflictSheet/          «Вже готуєш …»: повернутись або завершити й почати це (D1, F1)
│  ├─ CookingNoteSheet/              нотатка до кроку чи страви (F2, F7)
│  ├─ IngredientList/
│  ├─ CommentItem/
│  ├─ SignInForm/                    форма A4: і маршрут `/sign-in`, і AuthGateSheet
│  ├─ AuthGateSheet/                 A4 шторкою
│  ├─ NotificationsPrimerSheet/      A5
│  ├─ OfflineBanner/                 J2: смужка «Немає мережі» вгорі екранів, яким потрібна мережа
│  ├─ QuickTimerSheet/               F10
│  ├─ CollectionPickerSheet/         «Додати в колекцію»: колекції з позначкою й «Нова колекція» (D1, H1)
│  ├─ CollectionNameSheet/           назва колекції: створення й перейменування (H1, H2)
│  ├─ RecipeCard/                    картка рецепта в списку: процес, час, паралельні таймери; довгий тап — меню (H1, H2)
│  ├─ MenuSheet/                     шторка-меню з пунктами (D1, H1, H2)
│  ├─ ConfirmSheet/                  підтвердження незворотної дії (D1, H1, H2)
│  ├─ ReportSheet/                   I6
│  ├─ ProfileHeader/                 верх I1 і I2: аватар, ім'я, рядок про людину, кнопки екрана
│  ├─ ProfileRecipes/                вкладки «Рецепти / Фото» I1 і I2
│  ├─ PersonAvatar/                  аватар із приватного кошика або перша літера імені
│  ├─ PersonRow/                     людина в списку (I3, I5 «Заблоковані»)
│  ├─ CommentItem/                   запис D3 і відповідь: автор, текст, фото, серце, «Відповісти», «⋯», «надсилається / не надіслано»
│  ├─ CommunityPhoto/                фото коментаря чи «Приготували» з приватного кошика (D1, D3, D4, B1, I1, I2)
│  ├─ PhotoViewer/                   фото на весь екран поверх екрана: свайп убік і вниз, «×» (D3, D4)
│  ├─ ProductSuggestions/            підказки продуктів довідника під полем (E3, G1)
│  └─ BellButton/                    дзвіночок B1 і I1 з крапкою непрочитаного
│
├─ domain/                           ЧИСТА ЛОГІКА
│  ├─ recipe/        types.ts · schema.ts · scale.ts · validate.ts · draft.ts (чернетка редактора: інгредієнти, групи, кроки, місця, розкладка паралельно, перевірка E7)
│  ├─ cooking/       types.ts · planner.ts · session.ts · timers.ts · selectors.ts · constants.ts
│  │                 prep.ts (кроки підготовки F1) · process.ts (групи процесів, головний процес страви)
│  │                 view.ts (що показують екрани готування, F8 і картка B1; чорнило страви) · settings.ts (перемикачі готування з I5)
│  ├─ shopping/      merge.ts · departments.ts · group.ts · share.ts · row.ts
│  ├─ notebook/      types.ts (правки й нотатки зошита) · applyEdits.ts (копія = знімок + правки) · diff.ts (правки зі збереженої копії) · history.ts («Назад» / «Вперед») · view.ts (що D1 показує поверх переписаного рецепта)
│  ├─ book/          types.ts (розділи, сортування, колекції) · list.ts (розділ рецепта, пошук, сортування, склад і обкладинка колекції)
│  ├─ discover/      match.ts (збіг рецептів із продуктами, час, сортування C5) · moods.ts (чипи кроку 2 C3 і обмеження зі смаків A3)
│  ├─ products/      catalog.ts (продукт довідника: назви й синоніми чотирма мовами, відділ, склад для фільтрів, типова одиниця; рядок сервера → продукт; версія довідника)
│  ├─ tastes/        options.ts · tastes.ts (питання й варіанти A3)
│  ├─ notifications/ primer.ts (коли показувати A5) · feed.ts (види записів I4, куди веде тап, тексти push, що несе push)
│  ├─ links/         deepLink.ts (вид відкритого посилання для `deep_link_opened`)
│  ├─ people/        profile.ts (межі профілю, пошук від двох символів, стосунок двох людей)
│  ├─ sync/         merge.ts (останній запис перемагає по полях; злиття змін у черзі)
│  ├─ ai/           parallelize.ts (схеми запиту й відповіді паралелізатора, позначки невпевненості) · generate.ts (запит E6, чипи, смаки) · translate.ts (запит і перевірка перекладу D1) · contract.ts (конверт запиту до функції `ai`, коди помилок) · mockParallelize.ts, mockGenerate.ts (підміни моделі, доки постачальника не вибрано)
│  ├─ community/     comments.ts (ліміти D3 і D4, коли «Надіслати» активна, порядок відповідей, серце)
│  ├─ moderation/    reports.ts (причини скарги, коли «Надіслати» активна, що можна скаржити) · check.ts (запит і відповідь автоперевірки, підміна)
│  ├─ search/        filters.ts (фільтри C1/C2, чипи над результатами, швидкі категорії, що отримує сервер) · match.ts (пошук на пристрої, підказки продуктів)
│  ├─ subscription/  limits.ts (ліміти безкоштовного плану, що рахується готуванням) · plans.ts (плани J1 і ціни на картках) · triggers.ts (приводи пейвола, чи діє підписка)
│  └─ units/         convert.ts · format.ts
│
└─ shared/
   ├─ api/           client.ts · auth.ts · queryClient.ts · keys.ts · recipes.ts (еталонні рецепти, доки немає бази) · products.ts (довідник продуктів: копія серверного з перевіркою версії, без проєкту — підміна; `queries/products.ts` — хук `useProductCatalogue`) · recipeRows.ts (рядки таблиць рецепта ↔ `Recipe`, єдине місце з назвами колонок) · ai.ts (виклик серверної функції `ai`, помилки як `AiError` з кодом) · moderation.ts (автоперевірка, скарга, блокування; помилки як `ModerationError`) · search.ts (`search_recipes` і підказки назв; без Supabase — пошук на пристрої; помилки як `SearchError`) · people.ts (профілі, друзі, запрошення, стрічка I4, налаштування спільноти, push-токени, видалення акаунта; помилки як `PeopleError`) · peopleMock.ts (вигадані люди без проєкту) · devMember.ts (перемикач «мок-профіль» збірки для розробки: анонімний акаунт як увійшовший, люди й коментарі — з `peopleMock.ts`) · comments.ts (коментарі, питання, вподобання, фото «Приготували», стрічка друзів, підписані посилання на фото; без проєкту — у пам'яті; помилки як `CommunityError`) · syncBackend.ts (читання й запис рядків для синхронізації: інтерфейс і реалізація на Supabase) · queries/ · mutations/ · types.gen.ts (типи бази, генеруються після кожної міграції)
   ├─ data/          products/catalog.json (підміна довідника продуктів: продукти еталонних рецептів) · referenceRecipes/ (еталонні рецепти фази 1, JSON; translations/<en|de|pt>/ — їхні переклади, index.ts генерує scripts/data/build-translation-index.mjs)
   ├─ store/         persist.ts (MMKV, версія й міграція) · auth.ts · authGate.ts · notificationsPrimer.ts · network.ts · toast.ts (тост на весь застосунок) · preferences.ts · cookingSession.ts
   │                 notes.ts (нотатки F2/F7) · servings.ts (порції рецепта для D1 і F1) · history.ts (H3) · homeChecks.ts («є вдома» на D1, до кінця дня)
   │                 recentRecipes.ts (смуга «Продовжити» на B1) · drafts.ts · shoppingList.ts · discover.ts · generate.ts (форма E6 і залишок денного ліміту) · translations.ts (переклади D1 на пристрої)
   │                 syncQueue.ts (збережена черга змін, зроблених без мережі) · subscription.ts (кінець підписки, пораховані готування, показані один раз пейволи) · paywallGate.ts (дія, яку перервав ліміт, до покупки) · report.ts (що скаржимо в I6 і що робити після блокування)
   │                 serverRecipes.ts (відкриті чужі рецепти з сервера, цілі) · products.ts (копія серверного довідника продуктів і її версія) · searchHistory.ts (останні запити C1)
   │                 ownRecipes.ts (власні рецепти на пристрої й коли додані) · savedRecipes.ts (збережені чужі рецепти) · collections.ts (колекції книги) · recipeCreate.ts (відкрита шторка E1 і звідки) · notebook.ts (знімок оригіналу й нотатки переписаного рецепта)
   ├─ services/      analytics/ · notifications/ · liveActivity/ · sound/ · haptics/ · keepAwake/
   │                 storage/ · crashReporting/ · network/ (стан мережі через NetInfo; у збірці для розробки — «Імітувати офлайн») · purchases/ (`PurchasesBackend`: ціни, покупка, відновлення; підміна до SDK RevenueCat)
   │                 share/ (системне «Поділитись») · photo/ (камера й галерея F7 через expo-image-picker) · stepPhotos/ (локальні фото кроків)
   │                 sync/ (відправка черги й отримання змін з інших пристроїв; запускається з кореневого `_layout.tsx` через `useSync`)
   │                 push/ (реєстрація токена Expo цього пристрою з мовою; забути при «Вийти»)
│                 book/ (власні, збережені рецепти й колекції: зміна на пристрої й у черзі синхронізації; нова чернетка, публікація чернетки) · notebook/ (відкриття й збереження зошита) · ids/ (UUID і локальні id)
   ├─ ui/
   │  ├─ components/ UI-набір (див. 09-design-system.md)
   │  ├─ styles/     theme.ts · tokens.ts · unistyles.ts · fonts.ts
   │  ├─ icons/      іконки інтерфейсу
   │  └─ motion/     пресети анімацій
   ├─ hooks/         useNow.ts · useNetworkWatch.ts · useOnlineAction.ts · useAppFonts.ts · useAccountStart.ts · useAppLanguage.ts (мова застосунку: телефона лише при першому запуску, далі обрана в I5) · useAuthGate.ts · useNotificationsPrimer.ts · useUnitSystem.ts · useReduceTransparency.ts · useDraft.ts (чернетка зі стора `drafts` і її зміна) · useOpenDraft.ts (редактор на кроці, де чернетку покинули)
   │                 usePressed.ts · useCookingFormat.ts (кількість, тривалість і час на D1, F1, F2) · useCookingLifecycle.ts (перемикачі I5, дії сповіщень, повернення в незавершену сесію) · usePaywallGate.ts (відкрити J1 з приводом) · useLimitGates.ts (ліміти безкоштовного плану перед дією) · useSubscriptionLifecycle.ts (підписка при запуску, підрахунок готувань, пейвол після знайомства) · useDebounced.ts (значення після паузи) · usePushRegistration.ts (токен push, коли є акаунт і дозвіл) · useNewRecipeVisibility.ts (видимість нової чернетки з I5) …
   ├─ utils/
   ├─ i18n/          index.ts · locales/uk.json · en.json · de.json · pt.json
   └─ config/        environment.ts · constants.ts · features.ts (що вимкнено в цьому релізі: `FEATURES.community`)
```

## Файл маршруту

Файл у `src/app` нічого не знає про вміст екрана:

```tsx
// src/app/recipe/[id]/index.tsx
import { RecipeScreen } from '~/screens/RecipeScreens/Recipe';

export default RecipeScreen;
```

Параметри маршруту читає сам екран через `useLocalSearchParams`. Опції заголовка й анімації переходу задаються в найближчому `_layout.tsx`.

## Папка екрана

```
src/screens/CookingScreens/Cooking/
├─ index.tsx              збирає екран, обробники натискань, виклики track
├─ styles.ts
├─ sections/              частини, що читають дані й потрібні лише цьому екрану
│  ├─ CookingHeader/
│  ├─ StepPage/
│  └─ FinalPage/
├─ sheets/                шторки лише цього екрана
│  ├─ TimerDetailSheet/   F3
│  ├─ CookingPlanSheet/   F5
│  ├─ CookingExitSheet/   F6
│  ├─ DependencySheet/    крок чекає на таймер: зупинити його чи дати дограти
│  └─ ConfirmSheet/       підтвердження (завершити, скасувати таймер)
├─ hooks/                 логіка лише цього екрана (useTimersBlock.ts)
└─ __tests__/
```

Шторки — компоненти, а не маршрути. Маршрут — лише те, що займає весь екран.

## Папка компонента

Кожен компонент — папка, навіть на п'ять рядків:

```
TimerCard/
├─ index.tsx       логіка й розмітка
├─ styles.ts       StyleSheet з Unistyles, export default
├─ types.ts        якщо є власний тип пропсів
└─ __tests__/TimerCard.test.tsx
```

## Де що лежить

| Що треба зробити | Куди |
|---|---|
| Новий екран | `src/screens/<Група>/<Назва>/` + файл маршруту в `src/app` |
| Шторка одного екрана | `src/screens/<…>/<Екран>/sheets/<Назва>/` |
| Шторка, яку відкривають із кількох екранів | `src/widgets/<Назва>Sheet/` |
| Блок із даними на одному екрані | `src/screens/<…>/<Екран>/sections/<Назва>/` |
| Блок із даними на двох і більше екранах | `src/widgets/<Назва>/` |
| Примітив без стану й даних | `src/shared/ui/components/<Назва>/` |
| Правило продукту (перерахунок порцій, злиття покупок, розклад) | `src/domain/<область>/` |
| Дані з сервера | хук у `src/shared/api/queries/` або `mutations/` |
| Стан, що живе між екранами або запусками | `src/shared/store/<область>.ts` |
| Обгортка над SDK (сповіщення, звук, аналітика) | `src/shared/services/<назва>/` |
| Чиста функція без знань про продукт | `src/shared/utils/` |
| Перевикористовувана логіка зі станом | `src/shared/hooks/` |
| Зміна нативної частини | config plugin у `plugins/` |

## Дані й стан

| Вид даних | Де живе | Приклад |
|---|---|---|
| З сервера | TanStack Query, хуки в `shared/api` | рецепт, коментарі, профіль, результати пошуку |
| Локальні, що мають пережити перезапуск | Zustand + MMKV у `shared/store` | сесія готування, чернетки, список покупок, смаки, вибір у майстрі |
| Стан одного екрана | `useState` / `useReducer` в екрані | відкрита шторка, текст у полі |
| Обчислюване | селектори в `domain` | «залишилось на таймері», «наступний крок», «прогноз готовності» |

Правила:
- Екран і віджет не викликають `useQuery` / `useMutation` напряму — лише доменні хуки (`useRecipe(id)`, `useSaveRecipe()`).
- Результат запиту не копіюється в стор.
- Стор не імпортує інший стор.
- Список покупок, книга й нотатки — «спершу на пристрої»: зміна застосовується локально, стає в чергу й синхронізується.

## Рушій готування

Найважливіший код проєкту лежить у `src/domain/cooking` і не залежить від React:

| Файл | Що робить |
|---|---|
| `planner.ts` | З графів кроків одного — трьох рецептів будує одну чергу й розклад: топологічне сортування, довгі пасивні кроки раніше, два активні не накладаються, страви готові разом |
| `session.ts` | Редюсер сесії: `(session, action, now) → session`. Дії: `startStep`, `completeStep`, `acknowledgeTimer`, `adjustTimer`, `extendTimer`, `finishEarly`, `cancelTimer`, `skipStep`, `undoStep`, `finish`, `abandon` |
| `timers.ts` | Математика міток часу: `remainingSec(endsAt, now)`, `overdueSec`, `progress` |
| `selectors.ts` | `nextTodoStep`, `runningTimers`, `ringingTimers`, `forecastFinishAt`, `blockingTimers(stepId)` |
| `constants.ts` | Усі часові константи з [F-cooking.md](06-interactions/F-cooking.md) |

Ланцюжок однієї дії — «натиснув кнопку кроку з таймером»:

```
Cooking/index.tsx        onPress → cookingSession.startStep(stepId, source)
shared/store/cookingSession.ts
   1. session = domain.session.reduce(session, { type: 'startStep', stepId }, Date.now())
   2. зберегти в MMKV
   3. notifications.scheduleTimer(step, endsAt)      сервіси не кидають помилок
   4. liveActivity.sync(session)
   5. haptics.medium()
   6. track('timer_started', { … })
Cooking/index.tsx        анімація зльоту, авто-перехід через COOKING.AUTO_ADVANCE_AFTER_TIMER_MS
```

Наслідки:
- Таймер зберігає `endsAt`, а не лічильник. Екран раз на секунду бере `now` з одного хука `useNow` і рахує різницю. Окремих `setInterval` у картках немає.
- Усі зміни сесії йдуть через дії стору — незалежно від того, звідки натиснули (картка, «таблетка», міні-панель, сповіщення). Тому івенти готування шле стор, а не компонент; компонент передає лише `source`.
- Редюсер, планувальник і селектори покриті модульними тестами на 100 % гілок.

## Іменування

| Що | Правило | Приклад |
|---|---|---|
| Папка компонента, екрана, віджета | `PascalCase/` з `index.tsx` | `TimerCard/` |
| Компонент | іменований експорт, без `React.FC` | `export const TimerCard = (…) => …` |
| Тип пропсів | `<Компонент>Props` | `TimerCardProps` |
| Булеві пропси | `is…`, `has…`, `should…` | `isRinging` |
| Обробники | `on…` у пропсах, `handle…` усередині | `onPress`, `handleAcknowledge` |
| Хук | `use<Щось>.ts` | `useNow.ts` |
| Стор | `camelCase.ts`, експорт `use<Область>Store` | `useCookingSessionStore` |
| Сервіс | `camelCase/`, експорт `init<Назва>()` і функції | `initNotifications()` |
| Хук запиту | `use<Сутність>` / `use<Дія><Сутність>` | `useRecipe`, `useSaveRecipe` |
| Доменна функція | дієслово, чиста | `scaleIngredients`, `mergeShoppingItems` |
| Файл маршруту | `kebab-case.tsx` | `add-recipes.tsx` |
| Тест | `__tests__/<Суб'єкт>.test.ts(x)` | `__tests__/session.test.ts` |
| Ключ перекладу | `<область>.<компонент>.<зміст>` | `cooking.timer.ringTakeOff` |
| Івент аналітики | `snake_case`, з каталогу | `timer_started` |
| Константа | `SCREAMING_SNAKE_CASE` | `AUTO_ADVANCE_MS` |

## Імпорти

Лише через аліаси; жодних `../../`.

```ts
import { Button } from '~/shared/ui/components/Button';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { remainingSec } from '~/domain/cooking/timers';
import styles from './styles';
import { StepPage } from './sections/StepPage';     // лише власні вкладені папки
```

Аліаси: `~/app/*`, `~/screens/*`, `~/widgets/*`, `~/shared/*`, `~/domain/*`. Аліаси задані лише в `paths` у `tsconfig.json`: Metro й jest-expo читають їх звідти, окремого `babel.config.js` немає (Expo бере `babel-preset-expo` сам, разом із плагіном Reanimated). Файлів-«бочок» `index.ts`, що реекспортують цілий шар, немає.

## Конфігурація й секрети

- `process.env` і `Constants.expoConfig` читаються лише в `src/shared/config/environment.ts`; решта коду викликає `getConfig()`.
- Назва застосунку, bundle id, посилання й ключі SDK не зустрічаються в `src/` літералами.
- Ключі AI й сервісні ключі Supabase — лише на сервері (`supabase/functions`). У застосунку — лише публічний ключ.

## Переклади

- Кожен рядок, який бачить користувач, — з `i18next`. Літерал у розмітці — помилка.
- Мова-джерело — українська (`uk.json`); кожен ключ має бути в усіх файлах `locales/`. Мови першого релізу: українська, англійська, німецька, португальська (бразильський варіант, `pt.json`).
- Довжина рядків різна: німецький текст на третину довший за український, тож жодна кнопка чи мітка не має фіксованої ширини під текст.
- Множина — через форми `i18next` (`_one`, `_few`, `_many`): «1 таймер», «2 таймери», «5 таймерів».
- Одиниці й числа форматуються функціями з `domain/units`, а не склеюванням рядків.

## Тести

| Що | Чим | Вимога |
|---|---|---|
| `domain` | Jest, чисті функції | Кожна функція; для `cooking` — усі гілки |
| Стори | Jest, через `getState()` | Кожна дія; сервіси підмінені |
| Компоненти й віджети | React Native Testing Library | Поведінка за роллю, текстом або `testID`; без знімків |
| Екрани | React Native Testing Library | Головні дії з `06-interactions` і виклики `track` |
| Сценарій готування | Maestro (e2e) | Омлет зі шпинатом від «Почати готувати» до «Смачного!» |

Новий компонент не готовий без тесту поруч.

## Команди

```sh
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm test               # jest
npm run docs:events    # node scripts/docs/build-event-catalog.mjs --check
npm run i18n:check     # кожен ключ у всіх мовах, форми множини
npm run e2e            # Maestro: омлет від «Почати готувати» до «Смачного!» (симулятор, dev-збірка, Metro на 8082)
npm run db:check-rls   # два анонімні акаунти не бачать і не змінюють рядки одне одного (потрібен .env.local)
```

Після нетривіальної зміни запускаємо перші чотири й читаємо вивід; `db:check-rls` — після кожної міграції на проєкті розробки. Не кажемо «працює» без перевірки.

## Git

- Гілки: `feat/<область>-<коротко>`, `fix/…`, `docs/…`.
- Коміти: Conventional Commits (`feat(cooking): timer becomes a button when it rings`).
- Зміна поведінки, якої немає в `docs/06-interactions`, іде одним комітом разом зі зміною документа.
