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
│  └─ images/                 іконка, splash, ілюстрації
├─ plugins/                   config plugins — єдиний спосіб змінити нативну частину
├─ targets/                   віджет і Live Activity (якщо нативним target)
├─ scripts/                   службові скрипти (docs/build-event-catalog.mjs; recipe-base/ — конвеєр бази рецептів)
├─ supabase/                  міграції, RLS, edge functions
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
│  │  ├─ _layout.tsx                 нижня панель + міні-панель готування F8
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
│  ├─ user/[id].tsx                  I2
│  ├─ friends.tsx                    I3
│  ├─ notifications.tsx              I4
│  ├─ settings/
│  │  ├─ index.tsx                   I5
│  │  └─ [section].tsx               підекрани налаштувань
│  └─ paywall.tsx                    J1
│
├─ screens/                          ЕКРАНИ
│  ├─ EntryScreens/      Welcome · Onboarding · Tastes · SignIn
│  ├─ TodayTab/          Home
│  ├─ SearchTab/         Search · DiscoverWizard · DiscoverPhoto · DiscoverResults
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
│  ├─ TimersBlock/                   блок таймерів F2 (згорнутий і розгорнутий)
│  ├─ TimerCard/ · TimerChip/        круглий таймер і «таблетка»
│  ├─ ProcessIcon/ · ProcessAnimation/
│  ├─ CookingMiniPanel/              F8
│  ├─ RecipePlanTimeline/            шкала доріжок (E4, E7, F5)
│  ├─ IngredientList/
│  ├─ CommentItem/
│  ├─ AuthGateSheet/                 A4 шторкою
│  ├─ NotificationsPrimerSheet/      A5
│  ├─ QuickTimerSheet/               F10
│  ├─ CollectionPickerSheet/
│  └─ ReportSheet/                   I6
│
├─ domain/                           ЧИСТА ЛОГІКА
│  ├─ recipe/        types.ts · schema.ts · scale.ts · validate.ts
│  ├─ cooking/       types.ts · planner.ts · session.ts · timers.ts · selectors.ts · constants.ts
│  ├─ shopping/      merge.ts · departments.ts
│  ├─ notebook/      diff.ts · applyEdits.ts
│  ├─ discover/      match.ts
│  └─ units/         convert.ts · format.ts
│
└─ shared/
   ├─ api/           client.ts · keys.ts · queries/ · mutations/ · types.gen.ts
   ├─ store/         auth.ts · preferences.ts · cookingSession.ts · drafts.ts · shoppingList.ts · discover.ts
   ├─ services/      analytics/ · notifications/ · liveActivity/ · sound/ · haptics/ · keepAwake/
   │                 storage/ · crashReporting/ · purchases/ · share/ · media/
   ├─ ui/
   │  ├─ components/ UI-набір (див. 09-design-system.md)
   │  ├─ styles/     theme.ts · tokens.ts · unistyles.ts · fonts.ts
   │  ├─ icons/      іконки інтерфейсу
   │  └─ motion/     пресети анімацій
   ├─ hooks/         useNow.ts · useFocusChain.ts · useOnline.ts · useAppFonts.ts …
   ├─ utils/
   ├─ i18n/          index.ts · locales/uk.json · en.json · de.json · pt.json
   └─ config/        environment.ts · constants.ts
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
│  └─ CookingExitSheet/   F6
├─ hooks/                 логіка лише цього екрана (useStepPager.ts)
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
```

Після нетривіальної зміни запускаємо всі чотири й читаємо вивід. Не кажемо «працює» без перевірки.

## Git

- Гілки: `feat/<область>-<коротко>`, `fix/…`, `docs/…`.
- Коміти: Conventional Commits (`feat(cooking): timer becomes a button when it rings`).
- Зміна поведінки, якої немає в `docs/06-interactions`, іде одним комітом разом зі зміною документа.
