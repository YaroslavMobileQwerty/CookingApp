# Магазини: записи, анкети, сторінки

Покрокова інструкція для App Store Connect і Google Play Console: що де натискати і що відповідати на кожне питання. Розділ 11 у [release-manual-steps.md](release-manual-steps.md) посилається сюди.

Відповіді в анкетах склав агент 09.12.2026 за кодом і документацією: які дані застосунок збирає, куди їх надсилає, що бачать інші люди. Перед поданням їх має перевірити юрист разом із політикою конфіденційності: анкети й політика мусять казати одне й те саме. Рядки з позначкою **рекомендація** — це вибір, який робите ви; агент пояснив, чому радить саме так.

Частину анкет і сторінок заповнює скрипт `npm run stores` (розділ 7). Решту — вручну за цим документом; скрипт у кінці друкує, що саме.

Форми магазинів змінюються. Якщо питання в консолі звучить інакше, ніж тут, відповідайте за змістом таблиці «Що збирає застосунок» (розділ 1) і напишіть агенту — він оновить документ.

## 1. Що збирає застосунок

Джерело для обох анкет про дані (App Privacy і Data safety) та для політики конфіденційності.

| Дані | Звідки | Де лежать | Пов'язані з людиною | Навіщо |
|---|---|---|---|---|
| Пошта | Вхід через Apple або Google; в Apple може бути прихована адреса | Supabase Auth | Так | Акаунт, вхід, видалення акаунта |
| Ідентифікатор користувача | Supabase видає при першому запуску (анонімний акаунт) | Supabase, RevenueCat | Так | Акаунт, синхронізація, покупки |
| Ім'я профілю, «про себе», аватар | Людина вводить сама, необов'язково | Supabase (`profiles`, кошик `avatars`) | Так | Профіль у спільноті |
| Рецепти, нотатки «Зошита», колекції, список покупок, історія готувань | Людина створює | Supabase | Так | Книга, синхронізація між пристроями |
| Фото страв і кроків, фото «я приготував» | Камера або галерея | Supabase Storage | Так | Рецепти, спільнота |
| Коментарі, питання, вподобання, друзі, блокування, скарги | Людина створює | Supabase | Так | Спільнота, модерація |
| Смаки: кухні, дієта, алергени, «не їм», посуд, кількість конфорок | Людина обирає | Supabase (`user_preferences`) | Так | Добірка рецептів і фільтри |
| Фото продуктів і текст сторінок для AI-імпорту | Камера, вставлене посилання або текст | Не зберігаються окремо: ідуть у Google Gemini на обробку, результатом стає рецепт людини | Так (запит несе сесію) | AI-функції |
| Історія покупок | App Store / Google Play через RevenueCat | RevenueCat, Supabase (`subscriptions`, `subscription_offers`) | Так | Підписка, знижки |
| Push-токен пристрою | Система | Supabase (`push_tokens`) | Так | Сповіщення спільноти |
| Ідентифікатор установки (`x-install-id`) | Застосунок генерує випадково | Supabase (`ai_device_usage`) | Так | Денний ліміт AI на пристрій, захист від зловживань |
| Події використання (екрани, натискання) | Застосунок | Firebase Analytics | Ні: лише анонімний ідентифікатор установки, без id акаунта й особистих даних (правило 4 у [07-analytics.md](07-analytics.md)) | Аналітика продукту |
| Звіти про збої | Застосунок | Firebase Crashlytics | Ні | Виправлення помилок |
| Токен App Check | Apple App Attest / Google Play Integrity | Не зберігається | Ні | Захист AI-функції від запитів повз застосунок |

**Чого немає:**
- геолокації, контактів, мікрофона, здоров'я з HealthKit чи Health Connect;
- реклами й рекламних SDK, передачі даних брокерам;
- стеження між застосунками (Tracking в сенсі Apple), тож запиту ATT немає;
- рекламного ідентифікатора на iOS (`withoutAdIdSupport` у Firebase).

**Рекламний ідентифікатор на Android — треба вирішити до анкети.** Firebase Analytics сам додає в збірку дозвіл `com.google.android.gms.permission.AD_ID`, і тоді Analytics збирає рекламний ідентифікатор Android. Варіанти:
- **рекомендація:** заблокувати дозвіл у `app.config.ts` (`android.blockedPermissions`). Тоді в анкетах Google «рекламний ідентифікатор — ні». Analytics втратить лише демографію й інтереси, які вам і так не потрібні;
- лишити — тоді в розділі 4.4 «Advertising ID» відповідати «Yes, Analytics», а в Data safety додати «Device or other IDs → Advertising ID».

Скажіть агенту, який варіант обираєте; блокування — одна правка конфігурації.

**Алергени й дієта — питання до юриста.** Це вподобання для фільтра рецептів, не медичні записи. Агент відносить їх до «іншого вмісту користувача», а не до даних про здоров'я. Якщо юрист вирішить інакше, в обох анкетах додається пункт «Health».

**Обробники даних** (згадати в політиці конфіденційності): Supabase (база й сховище), Google Gemini (AI), Google Firebase (аналітика, збої, App Check), RevenueCat (покупки), Apple і Google (вхід, push, оплата).

## 2. Перед записами

1. **Назва застосунку — CookMore** (питання 9 у [05-open-questions.md](05-open-questions.md), обрано 09.12.2026). Перевірити, що вона вільна:
   - пошук в App Store і Google Play;
   - спроба створити запис у розділі 3 (App Store Connect не дасть зайняту назву);
   - торговельні марки в класах 9 і 42: https://www.tmdn.org/tmview (ЄС і світ), https://tmsearch.uspto.gov (США), https://sis.nipo.gov.ua (Україна).

   Іконка й заставка вже в застосунку; іконка 512×512 для Google Play — `assets/store/play-icon-512.png`, для App Store — `assets/images/icon.png` (1024×1024).
2. **Сторінки на вашому домені.** Обидва магазини вимагають посилання, тож вони мають існувати до заповнення анкет:

   | Сторінка | Де потрібна |
   |---|---|
   | Політика конфіденційності | App Store Connect (App Privacy), Play Console (App content і сторінка магазину), застосунок (J1 «Конфіденційність», I-налаштування) |
   | Умови користування (EULA) | App Store: обов'язкові для підписок — посилання в описі або в полі License Agreement; застосунок (J1 «Умови») |
   | Як видалити акаунт і дані | Play Console, Data safety: вебпосилання, де людина без застосунку може попросити видалення |
   | Підтримка | App Store Connect, Support URL; Play Console, контактна адреса |

   Агент зробить чернетки з таблиці розділу 1; остаточні тексти — за юристом.
3. **Юрист:** умови, політика, відповіді анкет цього документа, використання рецептів бази за ліцензією CC BY-SA (підписи авторів і джерел у застосунку вже є).

## 3. App Store Connect

### 3.1. Запис застосунку

**Apps → + → New App:**

| Поле | Що вписати |
|---|---|
| Platforms | iOS |
| Name | Назва з розділу 2, до 30 символів |
| Primary Language | English (U.S.) — **рекомендація**: цією мовою сторінку бачать у країнах, для яких немає перекладу. Українську, німецьку й португальську (Бразилія) додати як локалізації |
| Bundle ID | `com.yarapps.cookingapp` (з'являється у списку після розділу 3, крок 1 [release-manual-steps.md](release-manual-steps.md)) |
| SKU | `cookingapp` |
| User Access | Full Access |

### 3.2. App Information

| Поле | Що вписати |
|---|---|
| Subtitle | До 30 символів, для кожної мови; текст підготує агент |
| Category | Primary — **Food & Drink**, Secondary — **Lifestyle** |
| Content Rights | **Yes, it contains, shows, or accesses third-party content**, і позначити **I have the necessary rights**: рецепти бази й фото під ліцензіями CC BY-SA та сумісними, з підписами |
| Age Rating | Анкета нижче, розділ 3.3 |
| License Agreement | Стандартна угода Apple, якщо посилання на ваші умови стоїть в описі. Якщо умови містять пункти, яких немає в угоді Apple, — **Edit** і вставити текст умов |
| Privacy Policy URL | У розділі App Privacy, розділ 3.4 |

### 3.3. Age Rating

**App Information → Age Rating → Edit.** Очікуваний результат — **13+**: рецепти бази згадують алкоголь (вино, херес, портвейн у складі), а публічні рецепти й коментарі доступні іншим людям через пошук.

| Розділ | Пункт | Відповідь | Чому |
|---|---|---|---|
| In-App Controls | Parental Controls | No | Батьківського контролю немає |
| | Age Assurance | No | Вік не перевіряємо |
| Capabilities | Unrestricted Web Access | No | Вбудований браузер відкриває конкретні сторінки (умови, політика, джерело рецепта); вільного перегляду немає |
| | User-Generated Content | Yes | Публічні рецепти, коментарі, питання, фото «я приготував» |
| | Social Media | Yes (**рекомендація**) | Публічні рецепти й фото людей видно всім через пошук і профілі. Якщо Apple вважатиме, що соціальної стрічки немає, рейтинг усе одно лишиться 13+ через алкоголь |
| | Social Media Disabled for Users Under 13 | No | Declared Age Range API не викликаємо |
| | Messaging and Chat | No | Особистих повідомлень немає; коментарі під рецептом — це UGC, не чат |
| | Shared Location | No | Геолокації немає |
| | Advertising | No | Реклами немає |
| Mature Themes | Profanity or Crude Humor | None | Наш вміст без лайки; рецепти людей проходять автоперевірку, на будь-який вміст можна поскаржитись |
| | Horror/Fear Themes | None | |
| | Alcohol, Tobacco, or Drug Use or References | **Infrequent** | Алкоголь як інгредієнт у частині рецептів |
| | Dating and Relationships | No | |
| Medical or Wellness | Medical or Treatment Information | None | |
| | Health or Wellness Topics | None | Дієта й алергени — фільтр рецептів, порад про здоров'я немає |
| Sexuality or Nudity | Усі три пункти | None | |
| Violence | Усі чотири пункти | None | Ножі лише як кухонне приладдя в кроках, не зброя |
| Chance-Based Activities | Gambling, Loot Boxes | No | |
| | Simulated Gambling, Contests | None | |

Пункти Shared Location і Dating and Relationships Apple зробила обов'язковими для всіх застосунків до 12.01.2027. Якщо консоль покаже питання, якого тут немає, відповідайте «No / None»: у застосунку немає нічого понад таблицю розділу 1.

**Age Suitability URL** — лишити порожнім. **Override** не вмикати.

### 3.4. App Privacy

1. **Privacy Policy URL** → посилання з розділу 2.
2. **Get Started → Do you or your third-party partners collect data from this app?** → **Yes, we collect data from this app**.
3. Позначити типи даних і для кожного відповісти на три питання: навіщо, чи пов'язано з людиною (**Linked to the user**), чи використовується для стеження (**Used for tracking**). Для всіх типів **Used for tracking — No**.

| Розділ Apple | Тип | Purposes | Linked |
|---|---|---|---|
| Contact Info | Email Address | App Functionality | Yes |
| Contact Info | Name | App Functionality (ім'я профілю) | Yes |
| User Content | Photos or Videos | App Functionality | Yes |
| User Content | Other User Content | App Functionality (рецепти, нотатки, коментарі, список покупок, смаки, скарги) | Yes |
| Identifiers | User ID | App Functionality | Yes |
| Identifiers | Device ID | App Functionality (ліміт AI на пристрій), Analytics (ідентифікатор установки Firebase) | Yes |
| Purchases | Purchase History | App Functionality | Yes |
| Usage Data | Product Interaction | Analytics | No |
| Diagnostics | Crash Data | App Functionality | No |
| Diagnostics | Performance Data | App Functionality | No |

**Чого не позначати:** Location, Health & Fitness, Financial Info, Contacts, Browsing History, Search History (запити пошуку обробляються одразу й не зберігаються), Sensitive Info, Advertising Data, Audio.

Перевірте за сторінкою Firebase, що Analytics і Crashlytics не збирають більше, ніж тут: https://firebase.google.com/docs/ios/app-store-data-collection.

4. **Publish.**

### 3.5. Pricing and Availability

| Поле | Що обрати |
|---|---|
| Price | Free (USD 0) |
| Availability | Усі країни й регіони; ціни підписок для України й Бразилії — розділ 4, крок 7 [release-manual-steps.md](release-manual-steps.md) |
| Tax Category | App Store software (за замовчуванням) |
| iPhone and iPad Apps on Apple Silicon Mac | Вимкнути — **рекомендація**: на Mac застосунок не перевіряли |
| Apple Vision Pro | Вимкнути, з тієї ж причини |

### 3.6. Шифрування

Питання про експортне шифрування не з'явиться: у збірці стоїть `ITSAppUsesNonExemptEncryption = false` (застосунок користується лише стандартним HTTPS). Якщо консоль усе ж запитає — **None of the algorithms mentioned above**.

### 3.7. Сторінка версії (iOS App → 1.0 Prepare for Submission)

| Поле | Що вписати |
|---|---|
| iPhone Screenshots, 6.9″ | 3–10 знімків 1320 × 2868, для кожної мови |
| iPad Screenshots, 13″ | 3–10 знімків 2064 × 2752, для кожної мови. Обов'язкові: застосунок підтримує iPad (`supportsTablet: true`, лише портрет на весь екран, `requireFullScreen: true`). Знімок Live Activity сюди не йде: на iPad її немає |
| Promotional Text | До 170 символів, можна міняти без нової версії |
| Description | До 4000 символів. В кінці — рядок про підписку (назва, тривалість, ціна, автопродовження) і два посилання: умови користування й політика конфіденційності. Без них Apple відхиляє застосунки з підписками (правило 3.1.2) |
| Keywords | До 100 символів через кому, без пробілів, для кожної мови |
| Support URL | Сторінка підтримки з розділу 2 |
| Marketing URL | Необов'язково |
| Version | 1.0 |
| Copyright | `2026 <ваше ім'я або назва компанії>` |
| Routing App Coverage File | Не потрібен |
| In-App Purchases and Subscriptions | **+** → обидві підписки з розділу 4 [release-manual-steps.md](release-manual-steps.md). Перші підписки подаються лише разом із версією |
| Build | Збірка з TestFlight (розділ 6) |

**App Review Information:**

| Поле | Що вписати |
|---|---|
| Sign-in required | **Не позначати**: застосунок працює без входу (анонімний акаунт). Вхід через Apple — необов'язковий, рецензент зробить його своїм Apple ID |
| Contact Information | Ім'я, телефон, пошта, за якими Apple може зв'язатися |
| Notes | Англійською, текст нижче |
| Attachment | Необов'язково: коротке відео готування з двома таймерами |

Текст для **Notes**:

```
No account is needed: the app signs in anonymously on first launch. Sign in with Apple and Google are optional and only link the anonymous account.
Subscriptions (CookMore Pro, weekly and yearly) unlock AI features, unlimited cooking sessions, an unlimited recipe book and multi-recipe shopping lists. The paywall opens after onboarding or from Settings → Subscription.
User-generated content (public recipes, comments, photos) is moderated: public recipes pass an automatic review before anyone else sees them, every item can be reported, users can be blocked, and reports go to a human review queue.
Account deletion: Settings → Account → Delete account.
```

**Version Release:** **Manually release this version** — **рекомендація**: випускаєте самі, коли все готово.

## 4. Google Play Console

### 4.1. Запис застосунку

**Home → Create app:**

| Поле | Що обрати |
|---|---|
| App name | Назва з розділу 2, до 30 символів |
| Default language | English (United States) – en-US — **рекомендація**, з тієї ж причини, що й в App Store |
| App or game | App |
| Free or paid | Free. Змінити на платний потім не можна; підписки від цього не залежать |
| Declarations | Позначити обидва: Developer Program Policies і US export laws |

### 4.2. Store settings

**Grow users → Store presence → Store settings:**

| Поле | Що обрати |
|---|---|
| App category | Food & Drink |
| Tags | До п'яти, близьких до готування й рецептів, — консоль запропонує список |
| Email address | Адреса підтримки (видна в магазині) |
| Website | Необов'язково |
| Phone | Необов'язково |
| External marketing | Залишити увімкненим |

### 4.3. Сторінка магазину

**Grow users → Store presence → Main store listing**, для кожної мови (en-US, uk, de-DE, pt-BR):

| Поле | Обмеження |
|---|---|
| App name | До 30 символів |
| Short description | До 80 символів |
| Full description | До 4000 символів |
| App icon | 512 × 512 PNG, до 1 МБ |
| Feature graphic | 1024 × 500 JPG або PNG |
| Phone screenshots | 2–8 знімків, сторона від 320 до 3840 px, співвідношення не більше 2:1 |
| Tablet screenshots | Не потрібні: застосунок для телефона |

Тексти, іконку й знімки агент підготує з тестової збірки.

### 4.4. App content

**Monitor and improve → Policy and programs → App content.** Розділи йдуть у такому порядку, бо деякі відкриваються лише після попередніх.

**Privacy policy** → посилання з розділу 2.

**Ads** → **No, my app does not contain ads**.

**App access** → **All functionality in my app is available without any access restrictions**. Застосунок працює без входу; вхід через Google необов'язковий, а платні функції відкриває підписка, для якої Google облікових даних не вимагає.

**Content rating** → **Start questionnaire**:
1. Email — адреса для листів від IARC.
2. Category — **All Other App Types** (якщо в списку є окремі категорії, обрати **Reference, News, or Educational**: застосунок — довідник рецептів).
3. Відповіді:

   | Питання | Відповідь |
   |---|---|
   | Violence, fear, sexuality, nudity | No |
   | Profanity or crude humor | No |
   | Controlled substances: references to or depiction of alcohol, tobacco or drugs | **Yes — alcohol, references only** (інгредієнт у рецептах). Вживання не показуємо |
   | Gambling, simulated gambling | No |
   | Does the app allow users to interact or exchange content with other users? | **Yes** — публічні рецепти, коментарі, фото |
   | Does the app share the user's current location with other users? | No |
   | Does the app allow users to purchase digital goods? | **Yes** — підписка |
   | Does the app offer unrestricted internet access? | No |
   | Is the app primarily a news or educational product? | No |

4. **Save → Next → Submit**. Очікуваний результат — PEGI 12 / Teen чи близькі: через згадки алкоголю й спілкування людей.

**Target audience and content:**
- **Target age** → **18 and over** — **рекомендація**. Якщо позначити вікові групи до 13 років, застосунок підпадає під програму Families з окремими вимогами до реклами, SDK і даних дітей; 13–17 додає вимоги до захисту підлітків. Обмеження цільової аудиторії не забороняє підліткам завантажувати застосунок: це робить вікова категорія.
- **Appeal to children** → **No**.

**News app** → **No**.

**Data safety** → **Start**:

1. **Data collection and security:**

   | Питання | Відповідь |
   |---|---|
   | Does your app collect or share any of the required user data types? | Yes |
   | Is all of the user data collected by your app encrypted in transit? | Yes |
   | Which of the following methods of account creation does your app support? | **OAuth** (Sign in with Apple, Sign in with Google). Анонімний акаунт створюється сам і окремого варіанта не має |
   | Delete account URL | Сторінка «Як видалити акаунт і дані» з розділу 2 |
   | Do you provide a way for users to request that some or all of their data is deleted, without requiring them to delete their account? | Yes — рецепти, фото, коментарі видаляються в застосунку |
   | Has your app successfully completed an independent security review? | No |

2. **Data types.** Позначити й для кожного відповісти: Collected / Shared, ефемерно чи ні, обов'язково чи за вибором, навіщо.

   **Shared — No для всіх:** дані бачать лише наші обробники (Supabase, Firebase, RevenueCat, Gemini), а Google не вважає передачу обробнику «поширенням». Те, що людина сама публікує для інших (рецепти, коментарі), Google теж не вважає поширенням.

   | Розділ Google | Тип | Ефемерно | Обов'язково | Purposes |
   |---|---|---|---|---|
   | Personal info | Email address | Ні | Optional (лише якщо людина входить) | Account management |
   | Personal info | Name | Ні | Optional | App functionality |
   | Personal info | User IDs | Ні | Required | App functionality, Account management |
   | Financial info | Purchase history | Ні | Optional | App functionality |
   | Photos and videos | Photos | Ні | Optional | App functionality |
   | App activity | App interactions | Ні | Required | Analytics |
   | App activity | Other user-generated content | Ні | Optional | App functionality (рецепти, нотатки, коментарі й питання, список покупок, смаки, скарги) |
   | App info and performance | Crash logs | Ні | Required | App functionality |
   | App info and performance | Diagnostics | Ні | Required | App functionality |
   | Device or other IDs | Device or other IDs | Ні | Required | App functionality (ліміт AI на пристрій), Analytics |

   **Чого не позначати:** Location, Health and fitness, Contacts, Calendar, Audio, Files and docs, Web browsing, Search history. Advertising ID — лише якщо обрали «лишити дозвіл» у розділі 1.

   Перевірте за сторінкою Firebase: https://firebase.google.com/docs/android/play-data-disclosure.
3. **Preview → Submit**.

**Government apps** → **No**.

**Financial features** → **My app doesn't provide any financial features**.

**Health apps** → **My app does not have any health features**. Фільтр за алергенами й дієтою — не функція здоров'я в сенсі Google: немає відстеження харчування, ваги чи симптомів.

**Advertising ID** (з'являється для збірок з `targetSdk` 33 і новіших):
- дозвіл `AD_ID` заблоковано (розділ 1, рекомендація) → **No**;
- дозвіл лишили → **Yes**, purpose **Analytics**.

**Foreground service permissions** (з'являється після першого завантаження збірки): оголосити `FOREGROUND_SERVICE_SPECIAL_USE`.
- Опис: «таймери готування, які запустив користувач, із відліком у сповіщенні, доки їх не завершать».
- Google попросить коротке відео з постійним сповіщенням — агент запише його з емулятора.

**Exact alarm permission** (з'являється після першого завантаження збірки): оголосити `USE_EXACT_ALARM`, категорія — таймер (ПЛ13).
- Пояснення: «сповіщення „час вийшов" для таймерів готування, які запустив користувач; запізнення означає перетриману страву».
- Якщо рецензент відмовить, напишіть агенту: він прибере дозвіл, і сповіщення на Android знову приходитиме із запізненням до пів хвилини.

**Photo and video permissions** — не потрібне: застосунок вибирає фото системним вибором фото й не просить `READ_MEDIA_IMAGES`. Якщо консоль усе ж покаже цей розділ, напишіть агенту.

### 4.5. Країни

**Test and release → Production → Countries / regions → Add countries / regions:** усі. Ціни підписок для України й Бразилії — розділ 4, крок 7 [release-manual-steps.md](release-manual-steps.md).

## 5. Тексти сторінок

Агент підготує чотирма мовами (uk, en, de, pt-BR) з тестової збірки й покладе на вичитку в [texts-review.md](texts-review.md):

| Що | App Store | Google Play |
|---|---|---|
| Назва | 30 | 30 |
| Підзаголовок / короткий опис | 30 | 80 |
| Опис | 4000, з рядком про підписку й посиланнями | 4000 |
| Ключові слова | 100 | — |
| Рекламний текст | 170 | — |
| Знімки екрана | iPhone 6,9″, 3–10 | Телефон, 2–8, плюс банер 1024 × 500 |

## 6. Закрите тестування

**TestFlight.** Напишіть агенту — він надішле збірку `production` в App Store Connect. Внутрішні тестувальники (**Users and Access**) отримують її одразу, зовнішні — після перевірки Apple. Для зовнішнього тестування Apple попросить **Test Information**: опис, що тестувати, пошту для відгуків і ту саму примітку, що в 3.7.

**Перше завантаження в Google Play** (без нього не відкриються підписки, розділ 4, крок 5 [release-manual-steps.md](release-manual-steps.md)). Анкети, сторінку магазину й вікову категорію для цього заповнювати не треба, вони потрібні пізніше, перед перевіркою Google. Потрібні лише запис застосунку (4.1) і файл `.aab`, який збере агент (`preview` дає `.apk`, магазин його не приймає):
1. **Test and release → Testing → Internal testing → Create new release.**
2. **Play App Signing:** погодитись (**Continue**). Google тримає ключ підпису, а ключ EAS стає ключем завантаження. Змінити це потім складно, тож тут іншого вибору не робіть.
3. Перетягнути `.aab`, назва релізу — будь-яка, **Next → Save**. Після збереження мають відкритися **Monetize with Play → Products → Subscriptions** і розділи Foreground service та Exact alarm з 4.4. Якщо підписки досі закриті, розгорніть реліз на внутрішніх тестувальників (пункт 5): перевірки Google внутрішнє тестування не потребує.
4. **Settings → Payments profile:** створити платіжний профіль, інакше підписки не збережуться.
5. Якщо захочете розгорнути реліз на внутрішніх тестувальників, Play Console на сторінці **Publishing overview** покаже, чого бракує. Напевно — Foreground service і Exact alarm, бо збірка просить `FOREGROUND_SERVICE_SPECIAL_USE` і `USE_EXACT_ALARM`.

**Закрите тестування в Google Play.** **Test and release → Testing → Closed testing:** створити доріжку й завантажити `.aab`. Для особистих акаунтів, створених після листопада 2023 року, Google вимагає закритий тест із щонайменше 12 тестувальниками протягом 14 днів до виходу в продакшн; чинні умови — на сторінці **Dashboard** у Play Console.

**Після першого завантаження** поверніться в [release-manual-steps.md](release-manual-steps.md): розділ 3, крок 4 (клієнт Android із SHA-1 ключа Google Play), розділ 4, крок 5 і розділ 8, крок 1.

## 7. Скрипт `npm run stores`

Заповнює через API магазинів те, що API дозволяють. Відповіді бере з `scripts/stores/answers.ts`; той файл повторює розділи 3 і 4 цього документа, тож змінюєте відповідь — змініть обидва. Без `--apply` скрипт лише читає магазини й друкує план; з `--apply` записує.

**Що заповнює:**

| Магазин | Розділ | Що |
|---|---|---|
| App Store Connect | 3.2 | Content Rights, категорії Food & Drink і Lifestyle. Основну мову (English (U.S.)) скрипт не чіпає: її обирають при створенні запису, 3.1 |
| | 3.2, 3.4 | Privacy Policy URL для кожної мови сторінки |
| | 3.3 | Уся анкета Age Rating |
| | 3.7 | Ручний випуск, Copyright, Support URL; опис, ключові слова, рекламний текст і підзаголовок — якщо є `listing.json` |
| | 3.7 | App Review Information: контакти, «вхід не потрібен», Notes |
| Google Play | 4.2 | Мова за замовчуванням, пошта підтримки, сайт |
| | 4.3 | Назва, короткий і повний опис — якщо є `listing.json` |
| | 4.4 | Анкета Data safety (типи даних, мета, обов'язковість, шифрування) |

**Що лишається вручну** (API цього не дають): створити обидва записи (3.1, 4.1); App Privacy в App Store (3.4); ціна й країни (3.5, 4.5); знімки екрана, збірка й підписки до версії (3.7, 4.3); категорія й теги Google (4.2); у App content Google — усе, крім Data safety: Privacy policy, Ads, App access, Content rating, Target audience, News, Government, Financial, Health, Advertising ID, Foreground service, Exact alarm; у Data safety — способи створення акаунта й посилання на видалення акаунта (у CSV їх немає).

### Ключі

Обидва ключі — файли. Тримайте їх поза репозиторієм (наприклад, у `~/keys/`), у `.env.local` пишіть лише шлях. Агенту ключі не потрібні: скрипт запускаєте ви.

1. **App Store Connect:** **Users and Access → Integrations → App Store Connect API → Team Keys → +**, роль **App Manager**. Завантажте `.p8` (Apple дає його лише раз), перепишіть **Key ID** і **Issuer ID**.
2. **Google Play:**
   1. У Google Cloud Console: проєкт (можна той самий, що для входу через Google) → **APIs & Services → Library → Google Play Android Developer API → Enable**.
   2. **IAM & Admin → Service Accounts → Create service account**, ролі не потрібні. У нього **Keys → Add key → JSON**.
   3. У Play Console: **Користувачі й дозволи → Запросити користувача**, пошта сервісного акаунта. Термін доступу не ставити, адміністратором облікового запису не робити. Дозволи — на цей застосунок (**Надайте дозволи для окремих додатків → Додати програму**), не на весь обліковий запис. Три галочки, назви з довідки Play Console:

      | Галочка | Навіщо скрипту |
      |---|---|
      | Перегляд інформації про додаток (лише читання) | прочитати те, що вже заповнено; консоль часто вмикає її сама разом із двома наступними |
      | Керування сторінкою додатка | мова, пошта, сайт, назва й описи (4.2, 4.3) |
      | Керування деклараціями щодо правил | анкета Data safety (4.4) |

### `.env.local`

Політика конфіденційності й підтримка записані в `scripts/stores/answers.ts` (`STORE_PAGES`), бо це публічні сторінки:
- Privacy Policy URL — https://yaroslavmobileqwerty.github.io/sleepTherapySite/privacy-policy.html;
- Support URL — https://yaroslavmobileqwerty.github.io/sleepTherapySite/index.html#contact.

Решта — у `.env.local`, імена змінних — у `.env.example`:

| Змінна | Що |
|---|---|
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY_PATH` | Ключ App Store Connect і шлях до `.p8` |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_PATH` | Шлях до JSON сервісного акаунта |
| `STORE_TERMS_URL` | Умови користування з розділу 2 |
| `STORE_SUPPORT_EMAIL`, `STORE_WEBSITE` | Пошта підтримки й сайт для Google Play (сайт — необов'язково) |
| `STORE_COPYRIGHT` | Наприклад, `2026 <ваше ім'я або назва компанії>` |
| `ASC_REVIEW_FIRST_NAME`, `ASC_REVIEW_LAST_NAME`, `ASC_REVIEW_PHONE`, `ASC_REVIEW_EMAIL` | Контакт для рецензента Apple |

Порожню змінну скрипт пропускає й не стирає те, що вже є в магазині.

### Тексти сторінок

Коли тексти з розділу 5 вичитані, вони лягають у `scripts/stores/listing.json`. Поки файлу немає, скрипт текстів не чіпає.

```json
{
  "en-US": {
    "name": "",
    "subtitle": "",
    "description": "",
    "keywords": "",
    "promotionalText": "",
    "shortDescription": "",
    "fullDescription": ""
  }
}
```

Мови — `en-US`, `uk`, `de-DE`, `pt-BR`. `subtitle`, `description`, `keywords`, `promotionalText` ідуть в App Store, `shortDescription` і `fullDescription` — у Google Play, `name` — в обидва. Скрипт перевіряє ліміти з розділу 5 і те, що опис для App Store містить посилання на умови (`STORE_TERMS_URL`) і на політику конфіденційності. Нову мову в App Store він додає, лише якщо для неї є `name`.

### Запуск

Після записів 3.1 і 4.1:

```bash
npm run stores -- check
```

```bash
npm run stores -- apple
```

Перегляньте план, тоді те саме з `--apply`:

```bash
npm run stores -- apple --apply
```

Так само `google` і `google --apply`; `all` — обидва магазини. Наприкінці скрипт друкує, що лишилося зробити в консолях, і все, що магазин відхилив. Якщо Google відхилить Data safety через API, завантажте CSV вручну: **App content → Data safety → Import from CSV**.

```bash
npm run stores -- csv --out data-safety.csv
```

**Не перевірено** (у агента немає ключів, проти справжніх магазинів скрипт не запускали):
- що Google прийме через API анкету Data safety без способів створення акаунта й посилання на видалення акаунта. CSV повторює структуру зразка Google рядок у рядок (763 рядки), але колонку з підписами питань скрипт лишає порожньою;
- що Apple дозволить змінити Content Rights через API після створення запису;
- що цих трьох прав досить, щоб Google прийняв запис через API: назви звірені з довідкою Play Console, проти магазину скрипт не запускали.
