# 07 · Аналітика

Івенти закладені одразу під кожну дію з [06-interactions](06-interactions/README.md). Провайдер — Firebase Analytics, помилки збирає Crashlytics (рішення від 05.12.2026); код пише в обгортку, а не напряму в SDK.

## Правила

1. **Назва** — `snake_case`, схема `об'єкт_дія_в_минулому`: `timer_started`, `recipe_saved`, `cooking_finished`. Для натискань, що лише відкривають щось, — `…_opened` або `…_tapped`.
2. **Один івент — одна дія користувача або одна подія системи.** Не шлемо загальний `button_tapped` із назвою кнопки у властивості.
3. **Властивості** — `snake_case`, лише зі словника нижче. Нова властивість спершу додається в словник.
4. **Жодних особистих даних у властивостях:** ні тексту запитів, ні назв рецептів, ні пошти, ні тексту коментарів. Лише ідентифікатори, довжини, лічильники й переліки.
5. **Булеві** починаються з `is_`, `has_`, `did_` або є дієприкметником (`selected`, `checked`, `expanded`).
6. **Час** — у секундах (`_sec`), мілісекундах (`_ms`) або хвилинах (`_min`); одиниця завжди в назві.
7. **Івент шлеться після того, як дія відбулась**, а не при натисканні: `recipe_saved` — коли закладка справді змінила стан. Виняток — `…_tapped` і `…_opened`.
8. **Режим готування пише івенти офлайн** у локальну чергу й надсилає, коли з'явиться мережа; час події зберігається той, коли вона сталась.
9. Джерело правди — таблиці в `06-interactions`. Каталог унизу цього файлу генерується з них: `node scripts/docs/build-event-catalog.mjs`. Той самий скрипт генерує типи івентів (`src/shared/services/analytics/events.ts`, тип властивості — з колонки «Тип» словника) і карту маршрутів до кодів екранів (`screens.ts`, з рядків «Маршрут:»). У CI — той самий скрипт із `--check`.

## Як це виглядає в коді

```ts
// src/shared/services/analytics/events.ts — єдиний тип усіх івентів, генерується скриптом
export type AnalyticsEvents = {
  timer_started: {
    step_id: string;
    step_index: number;
    duration_sec: number;
    process: ProcessType;
    concurrent_timers: number;
  };
  timer_acknowledged: {
    step_id: string;
    overdue_sec: number;
    source: 'card' | 'chip' | 'detail' | 'mini_panel' | 'home_card' | 'notification';
  };
  recipe_saved: { recipe_id: string; source: SaveSource };
  // …кожен івент із каталогу
};

// src/shared/services/analytics/index.ts
export const track = <Name extends keyof AnalyticsEvents>(
  name: Name,
  ...props: AnalyticsEvents[Name] extends Record<string, never> ? [] : [AnalyticsEvents[Name]]
): void => { /* додає глобальні властивості, ставить у чергу, віддає провайдеру */ };
```

- `track` викликається з обробника на екрані або з дії стору — ніколи з компонентів `shared/ui`.
- `screen_viewed` шле сама навігація: один слухач у `src/app/_layout.tsx`, шторки — через обгортку `BottomSheet`.
- Назв івентів рядками в коді поза `events.ts` немає: помилка в назві не компілюється.
- Тест на кожен екран перевіряє, що головні дії викликають `track` із правильними властивостями.

## Глобальні властивості

Додаються до кожного івента автоматично.

| Властивість | Тип | Значення |
|---|---|---|
| `screen` | string | Код екрана (`F2`, `D1`) або шторки (`sheet_filters`). У кількох івентах указана явно — там це екран, якого стосується дія |
| `anon_id` | string | Анонімний ідентифікатор установки |
| `is_guest` | bool | Акаунт анонімний: вхід ще не прив'язано |
| `cooking_session_id` | string | Є, поки йде готування |
| `is_online` | bool | Чи була мережа в момент події |
| `app_version` | string | Версія й номер збірки |
| `platform` | enum | `ios`, `android` |
| `locale` | string | Мова інтерфейсу |

Ідентифікатор користувача передається провайдеру окремо (identify), а не властивістю івента.

## Словник властивостей

### Ідентифікатори
| Властивість | Тип | Значення |
|---|---|---|
| `recipe_id` | string | Рецепт |
| `recipe_ids` | string[] | Усі рецепти сесії готування в порядку додавання |
| `parent_recipe_id` | string | Оригінал переписаного рецепта |
| `active_recipe_id` | string | Рецепт, що готується зараз |
| `step_id` | string | Крок рецепта; він же ідентифікатор таймера |
| `blocking_step_id` | string | Крок, таймер якого ще йде |
| `ingredient_id` | string | Інгредієнт рецепта |
| `product_id` | string | Продукт із довідника |
| `item_id` | string | Позиція списку покупок |
| `collection_id` | string | Колекція |
| `comment_id` | string | Коментар або питання |
| `photo_id` | string | Фото «Приготували» |
| `target_user_id` | string | Людина, якої стосується дія |
| `friend_id` | string | Друг, чий запис у стрічці |
| `target_id` | string | Об'єкт скарги |

### Контекст
| Властивість | Тип | Значення |
|---|---|---|
| `source` | enum | Звідки почалась дія; набір значень залежить від івента (див. нижче) |
| `method` | enum | Яким способом виконано; залежить від івента |
| `media_source` | enum | `camera`, `gallery` |
| `kind` | enum | Різновид об'єкта; залежить від івента |
| `type` | enum | Тип сповіщення: `timer_done`, `timer_reminder`, `timers_ongoing` (постійне сповіщення Android з таймерами), `start_reminder`, `comment`, `question`, `reply`, `friend_request`, `friend_cooked` |
| `state` | enum | Стан віджета або міні-панелі: `idle`, `running`, `ringing` |
| `status` | enum | Стан кроку: `todo`, `running`, `ringing`, `done`, `skipped` |
| `permission_status` | enum | Відповідь на системний запит дозволу: `granted`, `denied`, `undetermined` |
| `app_state` | enum | `foreground`, `background` |
| `mode` | enum | `asap`, `at_time` |
| `meal` | enum | `breakfast`, `lunch`, `dinner` — пора дня, на яку підібрано рецепти |
| `target_mode` | enum | `asap`, `at_time` |
| `choice` | enum | Вибір у підтвердженні; залежить від івента |
| `action` | string | Назва дії, яку перервали або яка не вдалась (`comment_post`, `recipe_save`, `friend_add`) |
| `sheet` | string | Код шторки (`sheet_filters`) |
| `section` | string | Розділ книги, списку покупок, налаштувань або шторки «Обрати рецепт» (`book`, `today`, `starters`, `search`) |
| `tab` | string | Вкладка, на яку перейшли |
| `from_tab` | string | Вкладка, з якої пішли |
| `scope` | enum | `all`, `friends`, `book` |
| `view` | enum | `list`, `timeline` |
| `sort` | string | Обране сортування |
| `direction` | enum | `undo`, `redo` |
| `trigger` | string | Що викликало пейвол: `onboarding`, `first_cooking`, `cooking_limit`, `ai_feature`, `book_limit`, `shopping_limit`, `settings` |
| `reason` | string | Причина помилки або скарги, код із переліку |
| `error_code` | string | Код помилки, без тексту |
| `cta` | string | Код кнопки порожнього стану |
| `doc` | enum | `terms`, `privacy` |
| `host` | string | Домен посилання (`tiktok.com`), без шляху |
| `stage` | enum | `fetch`, `read`, `compose` |
| `key` | string | Назва налаштування |
| `value` | string | Нове значення налаштування або фільтра |
| `field` | string | Поле, яке підтверджували (`duration`, `amount`) |
| `changed_fields` | string[] | Назви змінених полів |
| `changed_questions` | string[] | Які питання смаків змінено |
| `filter` | string | Назва фільтра (`time`, `cuisine`, `exclude`) |
| `filters` | string[] | Назви активних фільтрів |
| `category` | string | Категорія рецепта або продуктів |
| `chip` | string | Код чипа |
| `polarity` | enum | `positive`, `negative` |
| `option` | string | Код варіанта відповіді |
| `question` | enum | `diet`, `cuisines`, `equipment`, `units` |
| `place` | enum | Місце кроку: `pot`, `pan`, `oven`, `grill`, `multicooker`, `board`, `bowl`, `kettle`, `other` |
| `process` | enum | Тип процесу з каталогу анімацій (`boil`, `fry`, `bake`, …) |
| `plan` | string | Код тарифу |
| `offer_type` | enum | Знижка в покупці: `intro` (перша оплата), `winback` (повернення), `none` |
| `visibility` | enum | `public`, `private` |
| `target` | enum | Що правили в зошиті: `title`, `ingredient`, `step` |
| `target_kind` | enum | Об'єкт скарги: `recipe`, `comment`, `photo`, `user` |

### Числа
| Властивість | Тип | Значення |
|---|---|---|
| `position` | int | Місце в списку, з нуля |
| `index` | int | Номер слайда, з нуля |
| `at_index` | int | Слайд, на якому пропустили |
| `step` | string | Крок майстра або редактора (`basics`, `ingredients`, `steps`, `1`, `2`) |
| `at` | enum | Екран підбору C3 або C4, на якому закрили (`entry`, `products`, `mood`, `photo`) |
| `path` | enum | Шлях підбору C3 (`products`, `photo`, `mood`) |
| `step_index` | int | Номер кроку рецепта, з нуля |
| `page` | int | Номер сторінки результатів |
| `count` | int | Скільки об'єктів зачепила дія |
| `rating` | int | Оцінка 1–5 |
| `servings` | int | Порції |
| `from` | int | Порції до зміни |
| `to` | int | Порції після зміни |
| `length` | int | Довжина тексту в символах |
| `query_length` | int | Довжина пошукового запиту |
| `prompt_length` | int | Довжина запиту до AI |
| `results_count` | int | Скільки знайдено |
| `filters_count` | int | Скільки фільтрів активні |
| `active_count` | int | Скільки фільтрів активні |
| `selected_count` | int | Скільки обрано |
| `answered_count` | int | На скільки питань відповіли |
| `skipped_count` | int | Скільки питань пропустили |
| `products_count` | int | Скільки продуктів обрано |
| `positive_count` | int | Скільки позитивних чипів |
| `negative_count` | int | Скільки негативних чипів |
| `chips_count` | int | Скільки чипів-уточнень |
| `missing_count` | int | Скільки інгредієнтів бракує |
| `recognized_count` | int | Скільки продуктів розпізнано на фото |
| `removed_count` | int | Скільки розпізнаних прибрали |
| `added_count` | int | Скільки додали вручну |
| `items_count` | int | Скільки позицій покупок |
| `merged_count` | int | Скільки позицій злилось із наявними |
| `pantry_skipped` | int | Скільки позицій «завжди є вдома» не додали |
| `recipes_count` | int | Скільки рецептів |
| `picked_count` | int | Скільки позначено для додавання |
| `cookings_count` | int | Скільки готувань завершено за весь час (за історією на пристрої) |
| `lines_count` | int | Скільки рядків вставили |
| `parsed_count` | int | Скільки рядків розібрано |
| `steps_count` | int | Кроків у рецепті |
| `timers_count` | int | Кроків із таймером |
| `tracks_count` | int | Доріжок |
| `ingredients_count` | int | Інгредієнтів |
| `edits_count` | int | Правок у зошиті |
| `notes_count` | int | Нотаток у зошиті |
| `uncertain_count` | int | Скільки значень AI позначив як непевні |
| `changed_count` | int | Скільки значень користувач виправив |
| `unread_count` | int | Непрочитаних сповіщень |
| `checked_items` | int | Відмічено в чеклисті |
| `prep_steps_done` | int | Підготовчих кроків зроблено на F1 |
| `steps_done` | int | Кроків зроблено |
| `steps_skipped` | int | Кроків пропущено |
| `steps_total` | int | Кроків усього |
| `timers_running` | int | Таймерів іде зараз |
| `timers_overdue` | int | Таймерів прострочено |
| `timers_rang_while_away` | int | Скільки спрацювало, поки застосунок був згорнутий |
| `concurrent_timers` | int | Скільки таймерів іде одночасно разом із цим |
| `concurrent_ringing` | int | Скільки таймерів дзвонить одночасно |
| `max_concurrent_timers` | int | Найбільше одночасних таймерів за сесію |
| `queued_actions` | int | Скільки дій чекало на мережу |

### Час
| Властивість | Тип | Значення |
|---|---|---|
| `duration_sec` | int | Тривалість таймера |
| `remaining_sec` | int | Скільки лишалось на таймері |
| `overdue_sec` | int | На скільки перетримано |
| `overdue_total_sec` | int | Сумарна перетримка за сесію |
| `delta_sec` | int | Зміна таймера, зі знаком |
| `add_sec` | int | На скільки продовжили |
| `elapsed_sec` | int | Тривалість сесії |
| `time_on_step_sec` | int | Скільки крок був на екрані до дії |
| `away_sec` | int | Скільки застосунок був згорнутий |
| `offline_sec` | int | Скільки не було мережі |
| `duration_ms` | int | Тривалість запиту |
| `time_limit_min` | int | Обмеження часу в підборі |
| `minutes_from_now` | int | Через скільки хвилин |
| `sequential_min` | int | Час рецепта по черзі |
| `parallel_min` | int | Час рецепта паралельно |

### Булеві
| Властивість | Тип | Значення |
|---|---|---|
| `selected` | bool | Стало обраним |
| `checked` | bool | Стало відміченим |
| `expanded` | bool | Стало розгорнутим |
| `collapsed` | bool | Стало згорнутим |
| `liked` | bool | Вподобання поставлено |
| `marked` | bool | Позначку поставлено |
| `accepted` | bool | Запит прийнято |
| `shown` | bool | Оригінал показано |
| `enabled` | bool | Увімкнено |
| `changed` | bool | Значення змінили |
| `restored` | bool | Покупки відновлено |
| `is_new_user` | bool | Акаунт створено цим входом |
| `is_own` | bool | Мій профіль |
| `is_reply` | bool | Це відповідь |
| `is_custom` | bool | Власний текст |
| `is_pantry` | bool | Продукт «завжди є вдома» |
| `is_cold_start` | bool | Запуск із нуля |
| `has_photo` | bool | Є фото |
| `has_caption` | bool | Є підпис |
| `has_comment` | bool | Є коментар до скарги |
| `has_product_id` | bool | Позиція прив'язана до довідника |
| `has_recipes` | bool | Позиція прийшла з рецептів |
| `did_rate` | bool | Оцінив на фініші |
| `did_photo` | bool | Додав фото на фініші |
| `did_note` | bool | Дописав нотатку на фініші |
| `did_share` | bool | Поділився на фініші |
| `during_cooking` | bool | Під час активного готування |
| `use_tastes` | bool | Смаки враховано |
| `notifications_enabled` | bool | Сповіщення дозволені |

## Значення перевантажених властивостей

| Івент | Властивість | Значення |
|---|---|---|
| `timer_acknowledged` | `source` | `card`, `chip`, `detail`, `mini_panel`, `home_card`, `notification` |
| `timer_detail_opened` | `source` | `tap`, `long_press` |
| `timers_block_toggled` | `source` | `tap`, `scroll`, `timer_started`, `timer_rang`, `auto` |
| `cooking_step_viewed` | `method` | `auto`, `swipe`, `plan`, `peek`, `timer_detail` |
| `cooking_prep_opened` | `source` | `recipe`, `history` |
| `cooking_note_added` | `source` | `finish`, `final_step`, `recipe_menu`, `book`, `recipe` |
| `recipe_rated`, `recipe_shared` | `source` | `finish`, `final_step`, `recipe_menu`, `book` |
| `cooked_photo_posted` | `source` | `finish`, `photos` |
| `recipe_saved`, `recipe_unsaved` | `source` | `home`, `search`, `discover`, `recipe`, `book`, `profile` |
| `shopping_items_added` | `source` | `recipe`, `recipe_menu`, `discover_missing`, `add_recipes`, `add_bar` |
| `recipe_create_opened` | `source` | `home`, `book` |
| `quick_timer_opened` | `source` | `home`, `book`, `cooking` |
| `recipe_generate_opened` | `source` | `search_empty`, `discover`, `create_sheet` |
| `discover_wizard_opened` | `source` | `home_banner`, `search` |
| `discover_product_toggled` | `source` | `grid`, `search` |
| `auth_method_tapped`, `auth_succeeded`, `auth_failed`, `auth_cancelled` | `method` | `apple`, `google` |
| `recipe_create_method_selected`, `recipe_draft_created` | `method` | `manual`, `link`, `ai`, `pdf` |
| `recipe_pdf_failed` | `reason` | `too_large`, `no_text`, `offline`, `unauthorized`, `bad_request`, `subscription_required`, `limit_reached`, `invalid_answer`, `unavailable`, `cancelled` |
| `recipe_published` | `method` | `manual`, `import`, `ai`, `fork` |
| `editor_ingredient_added` | `method` | `manual`, `paste` |
| `notebook_opened` | `source` | `header`, `note`, `recipe_menu` |
| `collection_created` | `source` | `book`, `picker` |
| `collection_opened` | `source` | `book` |
| `collection_recipe_added` | `source` | `recipe_toast`, `recipe_menu`, `book`, `collection` |
| `collection_cover_changed` | `media_source` | `recipe`, `gallery` |
| `review_saved`, `review_discarded`, `review_edit_tapped` | `source` | `import`, `ai`, `parallelize` |
| `nav_back_tapped` | `method` | `button`, `gesture`, `hardware` |
| `onboarding_slide_viewed` | `method` | `swipe`, `button` |
| `home_continue_tapped`, `home_continue_removed` | `kind` | `recipe`, `draft` |
| `comment_posted`, `comment_deleted`, `comment_composer_focused` | `kind` | `comment`, `question` |
| `comments_tab_changed` | `tab` | `comment`, `question` |
| `comments_opened` | `source` | `preview`, `all`, `ask` |
| `cooked_photos_opened` | `source` | `strip`, `all`, `profile` |
| `cooked_photo_add_tapped` | `source` | `photos` |
| `profile_opened` | `source` | `comments`, `photos`, `friends`, `search` |
| `notebook_edit_made`, `notebook_edit_reverted` | `kind` | `replace`, `strike`, `note`, `add` |
| `prep_item_checked` | `kind` | `ingredient`, `cookware` |
| `deep_link_opened` | `kind` | `recipe`, `comments`, `photos`, `profile`, `invite`, `collection` — окремо для кожного виду посилання (06.12.2026) |
| `editor_closed`, `notebook_closed` | `choice` | `save`, `discard`, `continue` |
| `dependency_prompt_resolved` | `choice` | `stop_timer`, `keep_timer` |
| `cooking_conflict_resolved` | `choice` | `return`, `replace` |
| `recipe_pdf_ready_answered` | `choice` | `open`, `later` |
| `recipe_pdf_backgrounded` | `stage` | `reading`, `laying` |

## Ключові метрики

| Метрика з [01-product.md](01-product.md) | Як рахуємо |
|---|---|
| Активація | Частка нових користувачів із хоча б одним `cooking_finished` за 7 днів після `app_opened` |
| Ядро | Частка `cooking_finished`, де `max_concurrent_timers` ≥ 2 |
| Утримання | Кількість `cooking_started` на користувача за тиждень |
| Якість таймерів | Медіана `overdue_sec` у `timer_acknowledged`; частка `timer_extended` |
| Воронка готування | `cooking_prep_opened` → `cooking_started` → `cooking_finished` (проти `cooking_abandoned`) |
| Воронка створення | `recipe_create_method_selected` → `recipe_published` / `review_saved` |

## Каталог івентів

<!-- events:start -->
Усього івентів: **308**. Згенеровано з `docs/06-interactions/` — руками не редагувати.

### account

| Івент | Властивості | Де виникає |
|---|---|---|
| `account_anonymous_created` | — | [J2](06-interactions/J-system.md) |
| `account_deleted` | — | [I5](06-interactions/I-people.md) |
| `account_deletion_opened` | — | [I5](06-interactions/I-people.md) |

### action

| Івент | Властивості | Де виникає |
|---|---|---|
| `action_failed` | `action`, `error_code` | [J2](06-interactions/J-system.md) |

### ai

| Івент | Властивості | Де виникає |
|---|---|---|
| `ai_limit_reached` | — | [J1](06-interactions/J-system.md) |

### app

| Івент | Властивості | Де виникає |
|---|---|---|
| `app_backgrounded` | — | [J2](06-interactions/J-system.md) |
| `app_opened` | `is_cold_start`, `source` | [J2](06-interactions/J-system.md) |

### auth

| Івент | Властивості | Де виникає |
|---|---|---|
| `auth_cancelled` | `method` | [A4](06-interactions/A-entry.md) |
| `auth_failed` | `method`, `error_code` | [A4](06-interactions/A-entry.md) |
| `auth_gate_dismissed` | `action` | [A4](06-interactions/A-entry.md) |
| `auth_gate_shown` | `action` | [I1](06-interactions/I-people.md), [Спільне](06-interactions/README.md) |
| `auth_method_tapped` | `method` | [A4](06-interactions/A-entry.md) |
| `auth_skipped` | — | [A4](06-interactions/A-entry.md) |
| `auth_succeeded` | `method`, `is_new_user` | [A4](06-interactions/A-entry.md) |

### book

| Івент | Властивості | Де виникає |
|---|---|---|
| `book_recipe_menu_opened` | `recipe_id`, `section` | [H1](06-interactions/H-book.md) |
| `book_recipe_tapped` | `recipe_id`, `section`, `position` | [H1](06-interactions/H-book.md), [H2](06-interactions/H-book.md), [H3](06-interactions/H-book.md) |
| `book_searched` | `query_length`, `results_count` | [H1](06-interactions/H-book.md) |
| `book_section_changed` | `section` | [H1](06-interactions/H-book.md) |
| `book_sort_changed` | `sort` | [H1](06-interactions/H-book.md) |

### camera

| Івент | Властивості | Де виникає |
|---|---|---|
| `camera_permission_result` | `permission_status` | [C4](06-interactions/C-search.md) |

### collection

| Івент | Властивості | Де виникає |
|---|---|---|
| `collection_cover_changed` | `collection_id`, `media_source` | [H2](06-interactions/H-book.md) |
| `collection_created` | `source` | [H1](06-interactions/H-book.md) |
| `collection_deleted` | `collection_id`, `recipes_count` | [H2](06-interactions/H-book.md) |
| `collection_opened` | `collection_id`, `source` | [H1](06-interactions/H-book.md) |
| `collection_recipe_added` | `collection_id`, `recipe_id`, `source` | [D1](06-interactions/D-recipe.md), [H1](06-interactions/H-book.md), [H2](06-interactions/H-book.md) |
| `collection_recipe_removed` | `collection_id`, `recipe_id` | [H2](06-interactions/H-book.md) |
| `collection_renamed` | `collection_id` | [H2](06-interactions/H-book.md) |
| `collection_reordered` | `collection_id` | [H2](06-interactions/H-book.md) |
| `collection_shared` | `collection_id`, `recipes_count` | [H2](06-interactions/H-book.md) |

### comment

| Івент | Властивості | Де виникає |
|---|---|---|
| `comment_composer_focused` | `kind` | [D3](06-interactions/D-recipe.md) |
| `comment_deleted` | `comment_id`, `kind` | [D3](06-interactions/D-recipe.md) |
| `comment_liked` | `comment_id`, `liked` | [D3](06-interactions/D-recipe.md) |
| `comment_photo_attached` | `media_source` | [D3](06-interactions/D-recipe.md) |
| `comment_photo_opened` | `comment_id` | [D3](06-interactions/D-recipe.md) |
| `comment_posted` | `recipe_id`, `kind`, `has_photo`, `length`, `is_reply` | [D3](06-interactions/D-recipe.md) |
| `comment_replies_expanded` | `comment_id` | [D3](06-interactions/D-recipe.md) |
| `comment_reply_started` | `comment_id` | [D3](06-interactions/D-recipe.md) |

### comments

| Івент | Властивості | Де виникає |
|---|---|---|
| `comments_opened` | `recipe_id`, `source` | [D1](06-interactions/D-recipe.md) |
| `comments_tab_changed` | `tab` | [D3](06-interactions/D-recipe.md) |

### cooked

| Івент | Властивості | Де виникає |
|---|---|---|
| `cooked_photo_add_tapped` | `recipe_id`, `source` | [D4](06-interactions/D-recipe.md) |
| `cooked_photo_deleted` | `photo_id` | [D4](06-interactions/D-recipe.md) |
| `cooked_photo_liked` | `photo_id`, `liked` | [D4](06-interactions/D-recipe.md) |
| `cooked_photo_posted` | `recipe_id`, `source`, `has_caption` | [D4](06-interactions/D-recipe.md), [F7](06-interactions/F-cooking.md) |
| `cooked_photo_viewed` | `photo_id`, `position` | [D4](06-interactions/D-recipe.md), [I1](06-interactions/I-people.md) |
| `cooked_photos_opened` | `recipe_id`, `source` | [D1](06-interactions/D-recipe.md) |

### cooking

| Івент | Властивості | Де виникає |
|---|---|---|
| `cooking_abandoned` | `recipe_ids`, `recipes_count`, `steps_done`, `steps_total`, `elapsed_sec`, `timers_running` | [F6](06-interactions/F-cooking.md) |
| `cooking_backgrounded` | `timers_running` | [F2](06-interactions/F-cooking.md) |
| `cooking_conflict_resolved` | `choice` | [D1](06-interactions/D-recipe.md), [F1](06-interactions/F-cooking.md) |
| `cooking_conflict_shown` | `recipe_id`, `active_recipe_id` | [D1](06-interactions/D-recipe.md), [F1](06-interactions/F-cooking.md) |
| `cooking_exit_opened` | `steps_done`, `timers_running` | [F2](06-interactions/F-cooking.md) |
| `cooking_finish_closed` | `did_rate`, `did_photo`, `did_note`, `did_share` | [F7](06-interactions/F-cooking.md) |
| `cooking_finished` | `recipe_ids`, `recipes_count`, `elapsed_sec`, `steps_done`, `steps_skipped`, `timers_count`, `max_concurrent_timers`, `overdue_total_sec` | [F2](06-interactions/F-cooking.md) |
| `cooking_foregrounded` | `away_sec`, `timers_rang_while_away` | [F2](06-interactions/F-cooking.md) |
| `cooking_minimized` | `timers_running` | [F6](06-interactions/F-cooking.md) |
| `cooking_next_step_tapped` | `step_index` | [F2](06-interactions/F-cooking.md) |
| `cooking_note_added` | `recipe_id`, `source`, `length` | [D1](06-interactions/D-recipe.md), [F2](06-interactions/F-cooking.md), [F7](06-interactions/F-cooking.md) |
| `cooking_plan_opened` | `step_index` | [F2](06-interactions/F-cooking.md) |
| `cooking_plan_step_tapped` | `step_id`, `step_index`, `status` | [F5](06-interactions/F-cooking.md) |
| `cooking_plan_view_changed` | `view` | [F5](06-interactions/F-cooking.md) |
| `cooking_prep_closed` | `recipe_id` | [F1](06-interactions/F-cooking.md) |
| `cooking_prep_opened` | `recipe_id`, `source`, `servings` | [D1](06-interactions/D-recipe.md), [H3](06-interactions/H-book.md) |
| `cooking_resumed` | `recipe_id`, `source` | [D1](06-interactions/D-recipe.md) |
| `cooking_session_restored` | `away_sec`, `timers_overdue` | [F2](06-interactions/F-cooking.md) |
| `cooking_started` | `recipe_ids`, `recipes_count`, `steps_count`, `timers_count`, `target_mode`, `checked_items`, `prep_steps_done`, `notifications_enabled` | [F1](06-interactions/F-cooking.md) |
| `cooking_step_completed` | `step_id`, `step_index`, `time_on_step_sec` | [F2](06-interactions/F-cooking.md), [F5](06-interactions/F-cooking.md) |
| `cooking_step_skipped` | `step_id`, `step_index` | [F5](06-interactions/F-cooking.md) |
| `cooking_step_undone` | `step_id`, `step_index` | [F2](06-interactions/F-cooking.md), [F5](06-interactions/F-cooking.md) |
| `cooking_step_viewed` | `step_id`, `step_index`, `method` | [F2](06-interactions/F-cooking.md), [F3](06-interactions/F-cooking.md) |

### deep

| Івент | Властивості | Де виникає |
|---|---|---|
| `deep_link_opened` | `kind`, `source` | [J2](06-interactions/J-system.md) |

### dependency

| Івент | Властивості | Де виникає |
|---|---|---|
| `dependency_prompt_resolved` | `choice` | [F2](06-interactions/F-cooking.md) |
| `dependency_prompt_shown` | `step_id`, `blocking_step_id` | [F2](06-interactions/F-cooking.md) |

### discover

| Івент | Властивості | Де виникає |
|---|---|---|
| `discover_category_tapped` | `category` | [C3](06-interactions/C-search.md) |
| `discover_change_tapped` | `path` | [C5](06-interactions/C-search.md) |
| `discover_mood_toggled` | `chip`, `polarity`, `selected` | [C3](06-interactions/C-search.md) |
| `discover_path_selected` | `path` | [C3](06-interactions/C-search.md) |
| `discover_photo_cancelled` | — | [C4](06-interactions/C-search.md) |
| `discover_photo_captured` | `media_source` | [C4](06-interactions/C-search.md) |
| `discover_photo_confirmed` | `recognized_count`, `removed_count`, `added_count` | [C4](06-interactions/C-search.md) |
| `discover_photo_failed` | `reason` | [C4](06-interactions/C-search.md) |
| `discover_photo_item_added` | `product_id` | [C4](06-interactions/C-search.md) |
| `discover_photo_item_removed` | `product_id` | [C4](06-interactions/C-search.md) |
| `discover_photo_opened` | — | [C3](06-interactions/C-search.md) |
| `discover_photo_retried` | `reason` | [C4](06-interactions/C-search.md) |
| `discover_product_toggled` | `product_id`, `selected`, `source` | [C3](06-interactions/C-search.md) |
| `discover_relax_tapped` | — | [C5](06-interactions/C-search.md) |
| `discover_result_tapped` | `recipe_id`, `position`, `missing_count` | [C5](06-interactions/C-search.md) |
| `discover_results_closed` | — | [C5](06-interactions/C-search.md) |
| `discover_servings_changed` | `servings` | [C5](06-interactions/C-search.md) |
| `discover_sort_changed` | `sort` | [C5](06-interactions/C-search.md) |
| `discover_submitted` | `path`, `products_count`, `positive_count`, `negative_count`, `time_limit_min`, `servings` | [C3](06-interactions/C-search.md), [C4](06-interactions/C-search.md) |
| `discover_time_selected` | `time_limit_min` | [C3](06-interactions/C-search.md) |
| `discover_wizard_closed` | `at` | [C3](06-interactions/C-search.md), [C4](06-interactions/C-search.md) |
| `discover_wizard_opened` | `source` | [B1](06-interactions/B-today.md), [C1](06-interactions/C-search.md) |

### editor

| Івент | Властивості | Де виникає |
|---|---|---|
| `editor_category_set` | `category` | [E2](06-interactions/E-create.md) |
| `editor_closed` | `step`, `choice` | [E2](06-interactions/E-create.md), [E4](06-interactions/E-create.md) |
| `editor_ingredient_added` | `method` | [E3](06-interactions/E-create.md) |
| `editor_ingredient_matched` | `product_id` | [E3](06-interactions/E-create.md) |
| `editor_ingredient_removed` | — | [E3](06-interactions/E-create.md) |
| `editor_ingredients_pasted` | `lines_count`, `parsed_count` | [E3](06-interactions/E-create.md) |
| `editor_ingredients_reordered` | — | [E3](06-interactions/E-create.md) |
| `editor_parallelize_failed` | `reason` | [E4](06-interactions/E-create.md) |
| `editor_parallelize_reverted` | — | [E4](06-interactions/E-create.md) |
| `editor_parallelize_succeeded` | `tracks_count`, `sequential_min`, `parallel_min` | [E4](06-interactions/E-create.md) |
| `editor_parallelize_tapped` | `steps_count` | [E4](06-interactions/E-create.md) |
| `editor_paste_opened` | — | [E3](06-interactions/E-create.md) |
| `editor_photo_added` | `media_source` | [E2](06-interactions/E-create.md) |
| `editor_photo_removed` | — | [E2](06-interactions/E-create.md) |
| `editor_step_added` | — | [E4](06-interactions/E-create.md) |
| `editor_step_completed` | `step` | [E2](06-interactions/E-create.md), [E3](06-interactions/E-create.md) |
| `editor_step_duration_set` | `duration_sec` | [E4](06-interactions/E-create.md) |
| `editor_step_moved_track` | — | [E4](06-interactions/E-create.md) |
| `editor_step_photo_added` | `media_source` | [E4](06-interactions/E-create.md) |
| `editor_step_photo_removed` | — | [E4](06-interactions/E-create.md) |
| `editor_step_place_set` | `place` | [E4](06-interactions/E-create.md) |
| `editor_step_removed` | — | [E4](06-interactions/E-create.md) |
| `editor_step_ring_label_set` | `is_custom` | [E4](06-interactions/E-create.md) |
| `editor_steps_reordered` | — | [E4](06-interactions/E-create.md) |
| `editor_view_changed` | `view` | [E4](06-interactions/E-create.md) |
| `editor_visibility_changed` | `visibility` | [E2](06-interactions/E-create.md) |

### empty

| Івент | Властивості | Де виникає |
|---|---|---|
| `empty_state_cta_tapped` | `screen`, `cta` | [H1](06-interactions/H-book.md), [J2](06-interactions/J-system.md) |

### error

| Івент | Властивості | Де виникає |
|---|---|---|
| `error_shown` | `screen`, `error_code` | [J2](06-interactions/J-system.md) |

### filter

| Івент | Властивості | Де виникає |
|---|---|---|
| `filter_removed` | `filter`, `value` | [B1](06-interactions/B-today.md), [C1](06-interactions/C-search.md) |
| `filter_toggled` | `filter`, `value`, `selected` | [C2](06-interactions/C-search.md) |

### filters

| Івент | Властивості | Де виникає |
|---|---|---|
| `filters_applied` | `active_count`, `filters` | [C2](06-interactions/C-search.md) |
| `filters_opened` | `active_count` | [B1](06-interactions/B-today.md), [C1](06-interactions/C-search.md) |
| `filters_reset` | `source` | [C1](06-interactions/C-search.md), [C2](06-interactions/C-search.md) |

### friend

| Івент | Властивості | Де виникає |
|---|---|---|
| `friend_invite_shared` | — | [I3](06-interactions/I-people.md) |
| `friend_removed` | `target_user_id` | [I2](06-interactions/I-people.md), [I3](06-interactions/I-people.md) |
| `friend_request_answered` | `target_user_id`, `accepted`, `source` | [I2](06-interactions/I-people.md), [I3](06-interactions/I-people.md), [I4](06-interactions/I-people.md) |
| `friend_request_cancelled` | `target_user_id` | [I2](06-interactions/I-people.md) |
| `friend_request_sent` | `target_user_id`, `source` | [I2](06-interactions/I-people.md), [I3](06-interactions/I-people.md) |

### friends

| Івент | Властивості | Де виникає |
|---|---|---|
| `friends_opened` | `source` | [I1](06-interactions/I-people.md) |
| `friends_tab_changed` | `tab` | [I3](06-interactions/I-people.md) |

### generate

| Івент | Властивості | Де виникає |
|---|---|---|
| `generate_cancelled` | — | [E6](06-interactions/E-create.md) |
| `generate_chip_toggled` | `chip`, `selected` | [E6](06-interactions/E-create.md) |
| `generate_example_tapped` | `position` | [E6](06-interactions/E-create.md) |
| `generate_failed` | `reason` | [E6](06-interactions/E-create.md) |
| `generate_limit_reached` | — | [E6](06-interactions/E-create.md) |
| `generate_submitted` | `prompt_length`, `chips_count`, `products_count`, `use_tastes` | [E6](06-interactions/E-create.md) |
| `generate_succeeded` | `duration_ms`, `steps_count` | [E6](06-interactions/E-create.md) |
| `generate_tastes_toggled` | `enabled` | [E6](06-interactions/E-create.md) |

### history

| Івент | Властивості | Де виникає |
|---|---|---|
| `history_entry_deleted` | `recipe_id` | [H3](06-interactions/H-book.md) |
| `history_entry_opened` | `recipe_id` | [H3](06-interactions/H-book.md) |
| `history_opened` | — | [H1](06-interactions/H-book.md) |

### home

| Івент | Властивості | Де виникає |
|---|---|---|
| `home_active_cooking_tapped` | `recipe_id` | [B1](06-interactions/B-today.md) |
| `home_continue_removed` | `recipe_id`, `kind` | [B1](06-interactions/B-today.md) |
| `home_continue_tapped` | `recipe_id`, `position`, `kind` | [B1](06-interactions/B-today.md) |
| `home_cooking_search_tapped` | — | [B1](06-interactions/B-today.md) |
| `home_cooking_start_tapped` | — | [B1](06-interactions/B-today.md) |
| `home_picker_recipe_tapped` | `recipe_id`, `section`, `position` | [B1](06-interactions/B-today.md) |
| `home_refreshed` | — | [B1](06-interactions/B-today.md) |
| `home_suggestion_tapped` | `recipe_id`, `position` | [B1](06-interactions/B-today.md) |

### import

| Івент | Властивості | Де виникає |
|---|---|---|
| `import_cancelled` | `stage` | [E5](06-interactions/E-create.md) |
| `import_failed` | `host`, `reason` | [E5](06-interactions/E-create.md) |
| `import_pasted` | — | [E5](06-interactions/E-create.md) |
| `import_submitted` | `host` | [E5](06-interactions/E-create.md) |
| `import_succeeded` | `host`, `duration_ms`, `steps_count` | [E5](06-interactions/E-create.md) |

### legal

| Івент | Властивості | Де виникає |
|---|---|---|
| `legal_link_opened` | `doc` | [A4](06-interactions/A-entry.md), [I5](06-interactions/I-people.md), [J1](06-interactions/J-system.md) |

### live

| Івент | Властивості | Де виникає |
|---|---|---|
| `live_activity_opened` | `timers_running` | [F9](06-interactions/F-cooking.md) |

### mini

| Івент | Властивості | Де виникає |
|---|---|---|
| `mini_panel_tapped` | `state` | [F8](06-interactions/F-cooking.md) |

### nav

| Івент | Властивості | Де виникає |
|---|---|---|
| `nav_back_tapped` | `screen`, `method` | [A2](06-interactions/A-entry.md), [A3](06-interactions/A-entry.md), [C3](06-interactions/C-search.md), [C4](06-interactions/C-search.md), [C5](06-interactions/C-search.md), [D1](06-interactions/D-recipe.md), [Спільне](06-interactions/README.md) |

### notebook

| Івент | Властивості | Де виникає |
|---|---|---|
| `notebook_closed` | `choice`, `edits_count` | [E8](06-interactions/E-create.md) |
| `notebook_edit_made` | `kind`, `target` | [E8](06-interactions/E-create.md) |
| `notebook_edit_reverted` | `kind`, `target` | [E8](06-interactions/E-create.md) |
| `notebook_opened` | `recipe_id`, `source` | [D1](06-interactions/D-recipe.md) |
| `notebook_original_toggled` | `recipe_id`, `shown` | [D1](06-interactions/D-recipe.md), [E8](06-interactions/E-create.md) |
| `notebook_saved` | `parent_recipe_id`, `edits_count`, `notes_count` | [E8](06-interactions/E-create.md) |
| `notebook_undo_tapped` | `direction` | [E8](06-interactions/E-create.md) |

### notification

| Івент | Властивості | Де виникає |
|---|---|---|
| `notification_item_tapped` | `type` | [I4](06-interactions/I-people.md) |
| `notification_opened` | `type`, `step_id` | [F9](06-interactions/F-cooking.md) |

### notifications

| Івент | Властивості | Де виникає |
|---|---|---|
| `notifications_all_read` | `count` | [I4](06-interactions/I-people.md) |
| `notifications_opened` | `source`, `unread_count` | [B1](06-interactions/B-today.md), [I1](06-interactions/I-people.md) |
| `notifications_permission_result` | `permission_status` | [A5](06-interactions/A-entry.md) |
| `notifications_primer_accepted` | — | [A5](06-interactions/A-entry.md) |
| `notifications_primer_dismissed` | — | [A5](06-interactions/A-entry.md) |
| `notifications_settings_opened` | `source` | [A5](06-interactions/A-entry.md), [I4](06-interactions/I-people.md) |

### offline

| Івент | Властивості | Де виникає |
|---|---|---|
| `offline_action_blocked` | `action` | [J2](06-interactions/J-system.md) |
| `offline_banner_tapped` | `screen` | [B1](06-interactions/B-today.md), [J2](06-interactions/J-system.md) |
| `offline_entered` | — | [J2](06-interactions/J-system.md) |
| `offline_exited` | `offline_sec`, `queued_actions` | [J2](06-interactions/J-system.md) |

### onboarding

| Івент | Властивості | Де виникає |
|---|---|---|
| `onboarding_completed` | — | [A2](06-interactions/A-entry.md) |
| `onboarding_skipped` | `at_index` | [A2](06-interactions/A-entry.md) |
| `onboarding_slide_viewed` | `index`, `method` | [A2](06-interactions/A-entry.md) |

### pantry

| Івент | Властивості | Де виникає |
|---|---|---|
| `pantry_item_toggled` | `product_id`, `selected` | [C3](06-interactions/C-search.md) |

### paywall

| Івент | Властивості | Де виникає |
|---|---|---|
| `paywall_closed` | `trigger` | [J1](06-interactions/J-system.md) |
| `paywall_plan_selected` | `plan` | [J1](06-interactions/J-system.md) |
| `paywall_viewed` | `trigger` | [A3](06-interactions/A-entry.md), [D1](06-interactions/D-recipe.md), [F1](06-interactions/F-cooking.md), [F7](06-interactions/F-cooking.md), [J1](06-interactions/J-system.md) |

### people

| Івент | Властивості | Де виникає |
|---|---|---|
| `people_searched` | `query_length`, `results_count` | [I3](06-interactions/I-people.md) |

### prep

| Івент | Властивості | Де виникає |
|---|---|---|
| `prep_all_checked` | `count` | [F1](06-interactions/F-cooking.md) |
| `prep_item_checked` | `kind`, `checked` | [F1](06-interactions/F-cooking.md) |
| `prep_recipe_added` | `recipe_id`, `recipes_count` | [F1](06-interactions/F-cooking.md) |
| `prep_recipe_picker_opened` | `recipes_count` | [F1](06-interactions/F-cooking.md) |
| `prep_recipe_removed` | `recipe_id`, `recipes_count` | [F1](06-interactions/F-cooking.md) |
| `prep_step_checked` | `step_id`, `checked` | [F1](06-interactions/F-cooking.md) |

### profile

| Івент | Властивості | Де виникає |
|---|---|---|
| `profile_edit_opened` | — | [I1](06-interactions/I-people.md) |
| `profile_opened` | `target_user_id`, `source` | [D1](06-interactions/D-recipe.md), [D3](06-interactions/D-recipe.md), [D4](06-interactions/D-recipe.md), [I3](06-interactions/I-people.md), [Спільне](06-interactions/README.md) |
| `profile_recipe_tapped` | `recipe_id`, `is_own` | [I1](06-interactions/I-people.md), [I2](06-interactions/I-people.md) |
| `profile_shared` | `is_own` | [I1](06-interactions/I-people.md), [I2](06-interactions/I-people.md) |
| `profile_tab_changed` | `tab`, `is_own` | [I1](06-interactions/I-people.md), [I2](06-interactions/I-people.md) |
| `profile_updated` | `changed_fields` | [I1](06-interactions/I-people.md) |

### purchase

| Івент | Властивості | Де виникає |
|---|---|---|
| `purchase_cancelled` | `plan` | [J1](06-interactions/J-system.md) |
| `purchase_failed` | `plan`, `error_code` | [J1](06-interactions/J-system.md) |
| `purchase_restore_tapped` | `restored` | [J1](06-interactions/J-system.md) |
| `purchase_started` | `plan` | [J1](06-interactions/J-system.md) |
| `purchase_succeeded` | `plan`, `offer_type` | [J1](06-interactions/J-system.md) |

### question

| Івент | Властивості | Де виникає |
|---|---|---|
| `question_answer_marked` | `comment_id`, `marked` | [D3](06-interactions/D-recipe.md) |

### quick

| Івент | Властивості | Де виникає |
|---|---|---|
| `quick_timer_opened` | `source` | [B1](06-interactions/B-today.md), [F2](06-interactions/F-cooking.md) |
| `quick_timer_preset_tapped` | `duration_sec` | [F2](06-interactions/F-cooking.md), [F10](06-interactions/F-cooking.md) |
| `quick_timer_process_selected` | `process` | [F10](06-interactions/F-cooking.md) |
| `quick_timer_started` | `process`, `duration_sec`, `during_cooking` | [F2](06-interactions/F-cooking.md), [F10](06-interactions/F-cooking.md) |

### recipe

| Івент | Властивості | Де виникає |
|---|---|---|
| `recipe_create_method_selected` | `method` | [E1](06-interactions/E-create.md) |
| `recipe_create_opened` | `source` | [B1](06-interactions/B-today.md), [H1](06-interactions/H-book.md) |
| `recipe_deleted` | `recipe_id` | [D1](06-interactions/D-recipe.md), [H1](06-interactions/H-book.md) |
| `recipe_draft_created` | `method` | [E1](06-interactions/E-create.md), [E5](06-interactions/E-create.md) |
| `recipe_draft_resumed` | `recipe_id` | [E1](06-interactions/E-create.md), [H1](06-interactions/H-book.md) |
| `recipe_edit_opened` | `recipe_id` | [D1](06-interactions/D-recipe.md) |
| `recipe_generate_opened` | `source` | [C1](06-interactions/C-search.md), [C5](06-interactions/C-search.md) |
| `recipe_ingredient_checked` | `recipe_id`, `ingredient_id`, `checked` | [D1](06-interactions/D-recipe.md) |
| `recipe_menu_opened` | `recipe_id` | [D1](06-interactions/D-recipe.md) |
| `recipe_original_opened` | `recipe_id`, `parent_recipe_id` | [D1](06-interactions/D-recipe.md) |
| `recipe_original_shown` | `recipe_id` | [D1](06-interactions/D-recipe.md) |
| `recipe_pdf_backgrounded` | `stage` | [E1](06-interactions/E-create.md) |
| `recipe_pdf_failed` | `reason` | [E1](06-interactions/E-create.md) |
| `recipe_pdf_imported` | `uncertain_count` | [E1](06-interactions/E-create.md) |
| `recipe_pdf_picked` | `picked_count`, `recipes_count` | [E1](06-interactions/E-create.md) |
| `recipe_pdf_read` | `recipes_count` | [E1](06-interactions/E-create.md) |
| `recipe_pdf_ready_answered` | `choice` | [E1](06-interactions/E-create.md) |
| `recipe_published` | `recipe_id`, `visibility`, `method`, `steps_count`, `timers_count`, `tracks_count`, `ingredients_count` | [E4](06-interactions/E-create.md) |
| `recipe_rated` | `recipe_id`, `rating`, `source` | [F7](06-interactions/F-cooking.md) |
| `recipe_saved` | `recipe_id`, `source` | [B1](06-interactions/B-today.md), [C1](06-interactions/C-search.md), [D1](06-interactions/D-recipe.md), [Спільне](06-interactions/README.md) |
| `recipe_servings_changed` | `recipe_id`, `from`, `to` | [D1](06-interactions/D-recipe.md), [F1](06-interactions/F-cooking.md) |
| `recipe_shared` | `recipe_id`, `source` | [D1](06-interactions/D-recipe.md), [F7](06-interactions/F-cooking.md) |
| `recipe_step_expanded` | `recipe_id`, `step_index` | [D1](06-interactions/D-recipe.md) |
| `recipe_translated` | `recipe_id` | [D1](06-interactions/D-recipe.md) |
| `recipe_unavailable_shown` | `recipe_id`, `reason` | [D1](06-interactions/D-recipe.md) |
| `recipe_unsaved` | `recipe_id`, `source` | [D1](06-interactions/D-recipe.md), [H1](06-interactions/H-book.md), [Спільне](06-interactions/README.md) |
| `recipe_visibility_changed` | `recipe_id`, `visibility` | [D1](06-interactions/D-recipe.md) |

### report

| Івент | Властивості | Де виникає |
|---|---|---|
| `report_opened` | `target_kind`, `target_id` | [D1](06-interactions/D-recipe.md), [D3](06-interactions/D-recipe.md), [D4](06-interactions/D-recipe.md), [I2](06-interactions/I-people.md) |
| `report_submitted` | `target_kind`, `reason`, `has_comment` | [I6](06-interactions/I-people.md) |

### retry

| Івент | Властивості | Де виникає |
|---|---|---|
| `retry_tapped` | `screen`, `error_code` | [D1](06-interactions/D-recipe.md), [J2](06-interactions/J-system.md) |

### review

| Івент | Властивості | Де виникає |
|---|---|---|
| `review_discarded` | `source` | [E7](06-interactions/E-create.md) |
| `review_edit_tapped` | `source` | [E7](06-interactions/E-create.md) |
| `review_field_confirmed` | `field`, `changed` | [E7](06-interactions/E-create.md) |
| `review_regenerate_tapped` | — | [E7](06-interactions/E-create.md) |
| `review_saved` | `source`, `uncertain_count`, `changed_count` | [E7](06-interactions/E-create.md) |
| `review_view_changed` | `view` | [E7](06-interactions/E-create.md) |

### screen

| Івент | Властивості | Де виникає |
|---|---|---|
| `screen_viewed` | `screen`, `source` | [Спільне](06-interactions/README.md) |

### search

| Івент | Властивості | Де виникає |
|---|---|---|
| `search_cleared` | — | [C1](06-interactions/C-search.md) |
| `search_focused` | — | [C1](06-interactions/C-search.md) |
| `search_recent_removed` | `position` | [C1](06-interactions/C-search.md) |
| `search_recent_tapped` | `position` | [C1](06-interactions/C-search.md) |
| `search_recents_cleared` | `count` | [C1](06-interactions/C-search.md) |
| `search_result_tapped` | `recipe_id`, `position`, `query_length` | [C1](06-interactions/C-search.md), [Спільне](06-interactions/README.md) |
| `search_results_paged` | `page` | [C1](06-interactions/C-search.md) |
| `search_scope_changed` | `scope` | [C1](06-interactions/C-search.md), [C2](06-interactions/C-search.md) |
| `search_submitted` | `query_length`, `scope`, `filters_count`, `results_count` | [C1](06-interactions/C-search.md), [G2](06-interactions/G-shopping.md) |
| `search_suggestion_tapped` | `position`, `kind` | [C1](06-interactions/C-search.md) |
| `search_today_tapped` | `recipe_id`, `position`, `meal` | [C1](06-interactions/C-search.md) |

### setting

| Івент | Властивості | Де виникає |
|---|---|---|
| `setting_changed` | `key`, `value` | [I5](06-interactions/I-people.md) |

### settings

| Івент | Властивості | Де виникає |
|---|---|---|
| `settings_section_opened` | `section` | [I1](06-interactions/I-people.md), [I5](06-interactions/I-people.md) |

### share

| Івент | Властивості | Де виникає |
|---|---|---|
| `share_extension_received` | `host` | [J2](06-interactions/J-system.md) |

### sheet

| Івент | Властивості | Де виникає |
|---|---|---|
| `sheet_dismissed` | `sheet` | [B1](06-interactions/B-today.md), [C2](06-interactions/C-search.md), [F6](06-interactions/F-cooking.md), [I6](06-interactions/I-people.md), [Спільне](06-interactions/README.md) |

### shopping

| Івент | Властивості | Де виникає |
|---|---|---|
| `shopping_add_book_opened` | — | [G2](06-interactions/G-shopping.md) |
| `shopping_add_recipe_opened` | `recipe_id` | [G2](06-interactions/G-shopping.md) |
| `shopping_add_recipes_opened` | `source` | [G1](06-interactions/G-shopping.md) |
| `shopping_bought_cleared` | `count` | [G1](06-interactions/G-shopping.md) |
| `shopping_found_recipe_opened` | `recipe_id` | [G1](06-interactions/G-shopping.md) |
| `shopping_item_added_manually` | `has_product_id` | [G1](06-interactions/G-shopping.md) |
| `shopping_item_checked` | `item_id`, `checked`, `has_recipes` | [G1](06-interactions/G-shopping.md) |
| `shopping_item_deleted` | `item_id`, `source` | [G1](06-interactions/G-shopping.md), [G3](06-interactions/G-shopping.md) |
| `shopping_item_edited` | `item_id`, `changed_fields` | [G3](06-interactions/G-shopping.md) |
| `shopping_item_opened` | `item_id` | [G1](06-interactions/G-shopping.md) |
| `shopping_items_added` | `source`, `recipe_id`, `items_count`, `recipes_count`, `merged_count`, `pantry_skipped` | [C5](06-interactions/C-search.md), [D1](06-interactions/D-recipe.md), [G1](06-interactions/G-shopping.md), [G2](06-interactions/G-shopping.md) |
| `shopping_list_shared` | `items_count` | [G1](06-interactions/G-shopping.md) |
| `shopping_preview_item_toggled` | `selected`, `is_pantry` | [G2](06-interactions/G-shopping.md) |
| `shopping_preview_opened` | `recipes_count` | [G2](06-interactions/G-shopping.md) |
| `shopping_recipe_toggled` | `recipe_id`, `selected` | [G2](06-interactions/G-shopping.md) |
| `shopping_recipes_tab_changed` | `tab` | [G2](06-interactions/G-shopping.md) |
| `shopping_section_toggled` | `section`, `collapsed` | [G1](06-interactions/G-shopping.md) |
| `shopping_sort_changed` | `sort` | [G1](06-interactions/G-shopping.md) |
| `shopping_source_recipe_opened` | `recipe_id` | [G1](06-interactions/G-shopping.md) |

### signed

| Івент | Властивості | Де виникає |
|---|---|---|
| `signed_out` | — | [I5](06-interactions/I-people.md) |

### store

| Івент | Властивості | Де виникає |
|---|---|---|
| `store_review_requested` | `cookings_count` | [F7](06-interactions/F-cooking.md) |

### support

| Івент | Властивості | Де виникає |
|---|---|---|
| `support_contact_tapped` | — | [I5](06-interactions/I-people.md) |

### tab

| Івент | Властивості | Де виникає |
|---|---|---|
| `tab_reselected` | `tab` | [Нижня панель](06-interactions/B-today.md) |
| `tab_selected` | `tab`, `from_tab` | [Нижня панель](06-interactions/B-today.md) |

### tastes

| Івент | Властивості | Де виникає |
|---|---|---|
| `tastes_completed` | `answered_count`, `skipped_count` | [A3](06-interactions/A-entry.md) |
| `tastes_option_toggled` | `question`, `option`, `selected` | [A3](06-interactions/A-entry.md) |
| `tastes_question_answered` | `question`, `selected_count` | [A3](06-interactions/A-entry.md) |
| `tastes_question_skipped` | `question` | [A3](06-interactions/A-entry.md) |
| `tastes_updated` | `changed_questions` | [A3](06-interactions/A-entry.md) |

### timer

| Івент | Властивості | Де виникає |
|---|---|---|
| `timer_acknowledged` | `step_id`, `overdue_sec`, `source` | [B1](06-interactions/B-today.md), [F2](06-interactions/F-cooking.md), [F3](06-interactions/F-cooking.md), [F8](06-interactions/F-cooking.md), [F9](06-interactions/F-cooking.md) |
| `timer_adjusted` | `step_id`, `delta_sec`, `remaining_sec` | [F3](06-interactions/F-cooking.md) |
| `timer_detail_opened` | `step_id`, `remaining_sec`, `source` | [F2](06-interactions/F-cooking.md) |
| `timer_extended` | `step_id`, `add_sec`, `overdue_sec` | [F3](06-interactions/F-cooking.md), [F9](06-interactions/F-cooking.md) |
| `timer_finished_early` | `step_id`, `remaining_sec` | [B1](06-interactions/B-today.md), [F3](06-interactions/F-cooking.md) |
| `timer_rang` | `step_id`, `app_state`, `concurrent_ringing` | [F2](06-interactions/F-cooking.md) |
| `timer_reminder_fired` | `step_id`, `app_state` | [F2](06-interactions/F-cooking.md) |
| `timer_started` | `step_id`, `step_index`, `duration_sec`, `process`, `concurrent_timers` | [F2](06-interactions/F-cooking.md) |

### timers

| Івент | Властивості | Де виникає |
|---|---|---|
| `timers_block_toggled` | `expanded`, `source` | [F2](06-interactions/F-cooking.md) |

### undo

| Івент | Властивості | Де виникає |
|---|---|---|
| `undo_tapped` | `action` | [J2](06-interactions/J-system.md) |

### update

| Івент | Властивості | Де виникає |
|---|---|---|
| `update_required_shown` | — | [J2](06-interactions/J-system.md) |
| `update_tapped` | — | [J2](06-interactions/J-system.md) |

### user

| Івент | Властивості | Де виникає |
|---|---|---|
| `user_blocked` | `target_user_id`, `source` | [I2](06-interactions/I-people.md), [I6](06-interactions/I-people.md) |
| `user_unblocked` | `target_user_id` | [I5](06-interactions/I-people.md) |

### welcome

| Івент | Властивості | Де виникає |
|---|---|---|
| `welcome_sign_in_tapped` | — | [A1](06-interactions/A-entry.md) |
| `welcome_start_tapped` | — | [A1](06-interactions/A-entry.md) |

### widget

| Івент | Властивості | Де виникає |
|---|---|---|
| `widget_opened` | `state` | [F9](06-interactions/F-cooking.md) |
<!-- events:end -->
