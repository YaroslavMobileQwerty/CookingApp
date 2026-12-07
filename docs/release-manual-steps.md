# Що зробити руками в сторонніх сервісах до релізу

Покрокова інструкція для власника. Тут лише те, що ще не зроблено і що агент зробити не може: вхід у ваші акаунти, оплата, юридичні рішення. Коди в дужках (ПЛ3, П5…) ведуть до [owner-questions.md](owner-questions.md), де описано, що зараз стоїть на місці кожного пункту.

**Ключі й паролі ніколи не надсилайте в чат.** Ключ сервісу кладеться в одне з трьох місць: секрети серверних функцій Supabase (**Edge Functions → Secrets**), змінні середовища EAS або файл `.env.local` у корені проєкту. Агенту достатньо написати «ключ додано».

Порядок — від того, що розблоковує найбільше. Розділи 1–8 можна робити на проєкті розробки вже зараз; 9–12 — ближче до релізу.

Що трапляється в кількох розділах:

- **Проєкт розробки Supabase:** `agfwiehbjcdpdykafkoa`, панель — https://supabase.com/dashboard/project/agfwiehbjcdpdykafkoa. Секрети функцій: **Edge Functions → Secrets**.
- **Проєкт Firebase:** `recipesbook-62e28`, панель — https://console.firebase.google.com/project/recipesbook-62e28.
- **Ідентифікатор застосунку** (bundle ID і package name): `com.yarapps.cookingapp`.
- **«Довгий випадковий рядок»** для вебхуків — згенеруйте в терміналі й скопіюйте результат:

  ```bash
  openssl rand -hex 32
  ```

---

## 0. Акаунти, яких ще немає

Supabase, Firebase, Expo (проєкт EAS), RevenueCat і Google AI Studio вже підключено.

| Сервіс | Де завести | Навіщо | Вартість |
|---|---|---|---|
| Apple Developer Program | https://developer.apple.com/programs/enroll | Збірки iOS, TestFlight, App Store, вхід через Apple, push | $99 на рік |
| Google Play Console | https://play.google.com/console/signup | Android, закрите тестування, Google Play | $25 одноразово |
| Resend | https://resend.com | Листи з кодом входу й листи про скарги | Безкоштовно до 3 000 листів на місяць |
| Домен | Будь-який реєстратор | Адреса відправника листів, політика конфіденційності, умови, сторінка видалення акаунта | ~$10–20 на рік |

---

## 1. AI: тариф і бюджет

1. Відкрийте https://aistudio.google.com → **API keys** і знайдіть ключ, який стоїть у секретах Supabase (`GEMINI_API_KEY`). У стовпці **Plan** має бути платний тариф. На безкоштовному запити йдуть на покращення продуктів Google, а ліміти низькі. Якщо тариф безкоштовний — **Set up billing** біля ключа.
2. **Google Cloud Console → Billing → Budgets & alerts → Create budget:** проєкт цього ключа, сума — наприклад, $20 на місяць на час розробки, сповіщення на 50, 90 і 100 %.

## 2. Листи з кодом входу (ПЛ2)

Зараз лист приходить із посиланням замість коду й лише на адреси учасників вашої організації Supabase. Потрібен домен.

1. **Resend → Domains → Add domain:** ваш домен. Resend покаже записи DNS (MX, TXT для SPF і DKIM) — додайте їх у реєстратора домену й натисніть **Verify**. Перевірка триває від кількох хвилин до години.
2. **Resend → API Keys → Create API key:** назва `supabase-smtp`, права **Sending access**, домен — ваш. Ключ показується один раз.
3. **Supabase → Authentication → Emails → SMTP Settings → Enable custom SMTP:**

   | Поле | Значення |
   |---|---|
   | Sender email | адреса на вашому домені, наприклад `no-reply@ваш-домен` |
   | Sender name | назва застосунку |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | ключ із кроку 2 |

4. **Supabase → Authentication → Emails → Templates:** у трьох шаблонах — **Confirm sign up**, **Magic Link**, **Change Email Address** — замініть посилання `{{ .ConfirmationURL }}` на код `{{ .Token }}`. Мінімальний вміст листа:

   ```html
   <h2>Ваш код входу</h2>
   <p style="font-size: 28px; letter-spacing: 4px"><strong>{{ .Token }}</strong></p>
   <p>Код діє одну годину. Якщо ви його не просили, просто не зважайте на цей лист.</p>
   ```

   Готові тексти шаблонів чотирма мовами агент підготує — попросіть.
5. **Supabase → Authentication → Rate Limits:** «Rate limit for sending emails» — після ввімкнення власного SMTP там 30 листів на годину; підніміть, наприклад, до 100.
6. Напишіть агенту «SMTP налаштовано» — він перевірить вхід за кодом на емуляторі.

## 3. Вхід через Apple і Google (ПЛ3)

Код готовий. Доки сервіси не налаштовано, кнопки показують помилку.

**Apple** (потрібен акаунт Apple Developer):

1. https://developer.apple.com/account/resources/identifiers/list → **+** → **App IDs → App**. Bundle ID — Explicit, `com.yarapps.cookingapp`. У списку Capabilities позначте **Sign In with Apple** і **Push Notifications** → **Register**. Якщо ідентифікатор уже є (його створює перша збірка EAS), відкрийте його й позначте ті самі два пункти.
2. **Supabase → Authentication → Sign In / Providers → Apple:** увімкнути; у **Client IDs** вписати `com.yarapps.cookingapp`; **Secret Key** лишити порожнім (застосунок входить системним вікном Apple, веб-вхід не потрібен) → **Save**.

**Google:**

3. https://console.cloud.google.com → проєкт `recipesbook-62e28` → **APIs & Services → OAuth consent screen:** тип **External**; назва застосунку, адреса підтримки, домен і посилання на політику конфіденційності; області доступу лишити стандартні (`email`, `profile`, `openid`) → **Publish app**.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID.** Потрібні такі клієнти:

   | Тип | Що вписати | Коли |
   |---|---|---|
   | Web application | Назва `CookingApp web`; більше нічого | Зараз |
   | iOS | Bundle ID `com.yarapps.cookingapp` | Зараз |
   | Android | Package name `com.yarapps.cookingapp`, SHA-1 ключа розробки | Зараз |
   | Android | Той самий package name, SHA-1 ключа EAS | Після першої збірки (розділ 9) |
   | Android | Той самий package name, SHA-1 ключа Google Play | Після першого завантаження в Play Console (розділ 11) |

   Для кожного ключа підпису — окремий клієнт Android. SHA-1 ключа розробки:

   ```bash
   keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android | grep SHA1
   ```

   SHA-1 ключа EAS покаже `npx eas-cli credentials -p android`; ключа Google Play — **Play Console → Test and release → App integrity → App signing**.
5. **Supabase → Authentication → Sign In / Providers → Google:** увімкнути. **Client IDs** — через кому ID клієнтів Web, iOS і всіх Android, Web першим. **Client Secret** — секрет клієнта Web. Увімкнути **Skip nonce checks** (вхід Google на iOS кладе в токен nonce, якого застосунок не знає) → **Save**.
6. У файл `.env.local` додайте два рядки. Значення не секретні:

   ```bash
   GOOGLE_WEB_CLIENT_ID=<ID клієнта Web>.apps.googleusercontent.com
   GOOGLE_IOS_CLIENT_ID=<ID клієнта iOS>.apps.googleusercontent.com
   ```

   Ті самі дві змінні підуть у EAS (розділ 9, крок 2).
7. Напишіть агенту «Google і Apple налаштовано». Він перезбере застосунок (iOS бере з ID клієнта схему адреси для повернення з вікна Google) і перевірить вхід на емуляторі й симуляторі.

## 4. Підписки: магазини й RevenueCat (ПЛ8, ПЛ9)

У RevenueCat (проєкт CookingApp) уже є доступ `cookingapp_pro`, пропозиція `default` з пакетами WEEKLY і ANNUAL та товари з ідентифікаторами з таблиці. У магазинах товари треба створити **з тими самими ідентифікаторами**, інакше RevenueCat їх не побачить.

| | Тижневий | Річний |
|---|---|---|
| App Store, Product ID | `cookingapp_pro_weekly` | `cookingapp_pro_yearly` |
| Google Play | підписка `cookingapp_pro`, базовий план `weekly` | та сама підписка, базовий план `yearly` |
| Ціна для США | $4.99, перший тиждень $0.99 | $39.99 |

Спершу потрібні записи застосунку в обох магазинах (розділ 11, крок 2).

1. **App Store Connect → Business → Agreements:** підписати **Paid Apps Agreement**, заповнити банківські й податкові дані. Без цього підписки не завантажуються навіть у тестовому середовищі.
2. **App Store Connect → застосунок → Monetization → Subscriptions → Create subscription group:** назва `CookingApp Pro`. У групі — дві підписки:
   - `cookingapp_pro_weekly`: тривалість 1 week, ціна $4.99. **Subscription Prices → + → Create Introductory Offer:** усі країни, тип **Pay as you go**, тривалість 1 week, ціна $0.99.
   - `cookingapp_pro_yearly`: тривалість 1 year, ціна $39.99.

   Для кожної — назва й опис чотирма мовами (**Localization**) і знімок екрана J1 для рецензента. Тексти й знімок агент підготує.
3. **App Store Connect → Users and Access → Integrations → In-App Purchase → Generate In-App Purchase Key:** завантажити файл `.p8` (віддається один раз). **RevenueCat → Apps & providers → iOS-застосунок → In-app purchase key configuration:** завантажити файл, вписати Key ID та Issuer ID з тієї ж сторінки App Store Connect.
4. **App Store Small Business Program:** подати заявку на https://developer.apple.com/app-store/small-business-program/enroll — комісія 15 % замість 30 %.
5. **Google Play Console → застосунок → Monetize with Play → Products → Subscriptions → Create subscription:** Product ID `cookingapp_pro`. У ній два базові плани:
   - `weekly`: Auto-renewing, період 1 week, ціна $4.99. У цьому плані **Add offer:** ID `intro`, право — **New customer acquisition**, одна фаза зі зниженою ціною на 1 тиждень, $0.99 (тип фази — **Recurring payment** на один період або **Single payment**: що запропонує консоль).
   - `yearly`: Auto-renewing, період 1 year, ціна $39.99.

   Обидва плани й пропозицію — **Activate**. Розділ підписок відкривається лише після завантаження першої збірки (розділ 11, крок 8) і створення платіжного профілю.
6. **Сервісний акаунт для RevenueCat:** покроково — https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials. Коротко: Google Cloud → проєкт `recipesbook-62e28` → увімкнути **Google Play Android Developer API** → **IAM & Admin → Service accounts → Create**, ролі **Pub/Sub Admin** і **Monitoring Viewer** → **Keys → Add key → JSON**. Далі **Play Console → Users and permissions → Invite new users:** адреса сервісного акаунта, права «View app information and download bulk reports», «View financial data, orders, and cancellation survey responses» і «Manage orders and subscriptions». Файл JSON — у **RevenueCat → Apps & providers → Android-застосунок → Service Account Credentials JSON**. Google вмикає доступ до 36 годин.
7. **Ціни для України й Бразилії** (питання 6): магазини перераховують ціну самі, але для цих двох країн її варто знизити вручну приблизно на третину. Числа — ваше рішення; задаються в ціновій таблиці кожної підписки в обох магазинах.
8. **Вебхук (ПЛ9).** Згенеруйте випадковий рядок. **Supabase → Edge Functions → Secrets → Add new secret:** назва `REVENUECAT_WEBHOOK_AUTH`, значення — рядок. **RevenueCat → Integrations → Webhooks → Add new configuration:**

   | Поле | Значення |
   |---|---|
   | Webhook URL | `https://agfwiehbjcdpdykafkoa.supabase.co/functions/v1/revenuecat` |
   | Authorization header value | той самий рядок |
   | Environment | Production and Sandbox |
   | Events | All events |

9. Напишіть агенту «підписки налаштовано». Він надішле тестову подію з RevenueCat, перевірить покупку в тестовому середовищі магазинів і ввімкне `ai_settings.require_subscription`.

## 5. Push-сповіщення спільноти (ПЛ10)

Усе безкоштовне: функція Supabase `push` надсилає через Expo Push. Кроки 3 і 4 потребують акаунтів Apple Developer і входу в EAS (розділ 9, крок 1).

1. Згенеруйте випадковий рядок. **Supabase → Edge Functions → Secrets:** `PUSH_WEBHOOK_SECRET` — рядок; `PUSH_MODE` — `live`.
2. **Supabase → Integrations → Database Webhooks** (у старому меню — Database → Webhooks) **→ Create a new hook:**

   | Поле | Значення |
   |---|---|
   | Name | `push-on-notification` |
   | Table | `public.notifications` |
   | Events | лише **Insert** |
   | Type | Supabase Edge Functions |
   | Edge Function | `push`, метод POST |
   | HTTP Headers | **Add new header:** `x-push-secret` = той самий рядок |

3. **iOS:** у терміналі `npx eas-cli credentials -p ios` → профіль **production** → **Push Notifications: Manage your Apple Push Notifications Key** → **Set up a new key**. EAS попросить вхід в Apple Developer і створить ключ APNs сам.
4. **Android:** **Firebase → Project settings → Service accounts → Generate new private key** — завантажиться файл JSON. Далі `npx eas-cli credentials -p android` → **production** → **Google Service Account** → **Manage your Google Service Account Key for Push Notifications (FCM V1)** → **Upload a new service account key** → шлях до файла. Файл не кладіть у теку проєкту.
5. Напишіть агенту «push налаштовано» — він перевірить доставку на тестовій збірці.

## 6. Іконка сповіщень Android

Android малює маленьку іконку сповіщення лише силуетом, тож зараз сповіщення таймерів показують стандартну іконку.

1. Потрібен файл PNG 96 × 96: білий знак на прозорому тлі, без напівпрозорих тіней і кольору. Знак — спрощений силует з іконки застосунку.
2. Покладіть його в `assets/images/notification-icon.png` і напишіть агенту «іконка сповіщень готова». Він пропише її в `expo-notifications` і в notifee та перевірить на емуляторі.

## 7. Листи про нові скарги (ПЛ12)

Без власного домену лист прийде лише на адресу, з якою ви зареєструвались у Resend.

1. **Resend → API Keys → Create API key:** назва `report-notify`, права **Sending access**. Ключ із розділу 2 теж підійде, але окремий простіше відкликати.
2. **Supabase → Edge Functions → Secrets:**

   | Назва | Значення |
   |---|---|
   | `RESEND_API_KEY` | ключ із кроку 1 |
   | `REPORT_NOTIFY_TO` | адреса команди; кілька — через кому |
   | `REPORT_NOTIFY_FROM` | адреса на вашому домені, наприклад `reports@ваш-домен` |
   | `REPORT_WEBHOOK_SECRET` | новий випадковий рядок |

3. **Supabase → Integrations → Database Webhooks → Create a new hook:** назва `report-notify`, таблиця `public.reports`, подія **Insert**, тип Supabase Edge Functions, функція `report-notify`, метод POST, заголовок `x-report-secret` = рядок із `REPORT_WEBHOOK_SECRET`.
4. Перевірка: поскаржтесь на будь-який рецепт у застосунку — лист має прийти за хвилину.

## 8. Перевірка справжності застосунку: Firebase App Check

Безкоштовно. Застосунок уже надсилає токен App Check з кожним AI-запитом, функція `ai` вміє його перевіряти. Поки секрету `FIREBASE_PROJECT_NUMBER` немає, перевірка вимкнена.

1. **Firebase → App Check → Apps → Android-застосунок → Play Integrity → Register:** вписати SHA-256 ключа підпису. Їх два: ключ EAS (`npx eas-cli credentials -p android`) і ключ Google Play (**Play Console → App integrity → App signing**) — додайте обидва. Перед цим **Play Console → App integrity → Play Integrity API → Link Cloud project:** проєкт `recipesbook-62e28`.
2. **Firebase → App Check → Apps → iOS-застосунок → App Attest → Register:** Team ID — з https://developer.apple.com/account → Membership details. Запасний **DeviceCheck:** ключ із **Apple Developer → Keys → + → DeviceCheck**, файл `.p8` і Key ID вписати там само.
3. **Токен для збірок розробки.** Запустіть збірку розробки й знайдіть у журналі рядок із debug-токеном:

   ```bash
   adb logcat | grep -i "debug token"
   ```

   На iOS рядок видно в консолі Xcode. Додайте токен у **Firebase → App Check → Apps → ⋮ → Manage debug tokens**. Агент може знайти токен сам — попросіть.
4. **Firebase → Project settings → General → Project number** → **Supabase → Edge Functions → Secrets:** `FIREBASE_PROJECT_NUMBER` = це число. Відтоді перевірка працює в режимі спостереження: недійсні токени лише пишуться в журнал функції (`ai.appCheck refused a token`), запити проходять.
5. Через один-два тижні, коли в журналі майже немає відмов від справжніх збірок, додайте секрет `APP_CHECK_MODE` = `enforce`: запит без дійсного токена отримає `unauthorized`. Повернути спостереження — видалити секрет; вимкнути зовсім — `APP_CHECK_MODE` = `off`.

---

## 9. Збірки (EAS)

1. Вхід у терміналі:

   ```bash
   npx eas-cli login
   ```

2. **Змінні середовища.** Збірка EAS не бачить `.env.local`. Відкрийте https://expo.dev → проєкт `cooking-app` → **Environment variables → Add variables** і додайте в середовища **development**, **preview** і **production** (visibility — Plain text, вони не секретні):

   | Назва | Звідки значення |
   |---|---|
   | `SUPABASE_URL` | `.env.local`; для production — з бойового проєкту (розділ 10) |
   | `SUPABASE_PUBLISHABLE_KEY` | так само |
   | `GOOGLE_WEB_CLIENT_ID` | розділ 3, крок 6 |
   | `GOOGLE_IOS_CLIENT_ID` | розділ 3, крок 6 |
   | `REVENUECAT_IOS_KEY` | `.env.local` |
   | `REVENUECAT_ANDROID_KEY` | `.env.local` |
   | `REVENUECAT_TEST_STORE_KEY` | `.env.local`; лише в development і preview |

3. **Файли Firebase.** Тека `firebase/` не потрапляє в git, тому й у збірку EAS. Завантажте обидва файли як файлові змінні — кожну команду тричі, для `development`, `preview` і `production`:

   ```bash
   npx eas-cli env:create --environment preview --name GOOGLE_SERVICES_JSON --type file --value ./firebase/google-services.json --visibility secret
   ```

   ```bash
   npx eas-cli env:create --environment preview --name GOOGLE_SERVICE_INFO_PLIST --type file --value ./firebase/GoogleService-Info.plist --visibility secret
   ```

4. Напишіть агенту «змінні EAS додано» — він запустить збірки `preview` для iOS і Android. Під час першої iOS-збірки EAS попросить вхід в Apple Developer, щоб створити сертифікат і профіль: дозвольте. Під час першої Android-збірки — згода створити ключ підпису: теж так.
5. Після першої Android-збірки поверніться до розділу 3, крок 4 (клієнт Android із SHA-1 ключа EAS) і розділу 8, крок 1.
6. **iPhone для тестових збірок:**

   ```bash
   npx eas-cli device:create
   ```

   Команда дасть посилання й QR-код: відкрийте їх на iPhone й установіть профіль. Після цього потрібна нова збірка iOS. Інший шлях — одразу TestFlight (розділ 11, крок 8).
7. **Ручна перевірка на справжніх пристроях** (П5), на iPhone й Android:
   - запустити таймер на 2 хв, заблокувати екран — сповіщення «час вийшов» приходить вчасно, зі звуком;
   - кнопки «Готово» і «+1 хв» у сповіщенні працюють, коли застосунок згорнуто й коли його змахнули зі списку;
   - Android: постійне сповіщення з відліком висить, доки триває готування, і зникає після завершення;
   - будильник у застосунку грає в беззвучному режимі й замовкає після підтвердження;
   - звуки шести процесів — послухати й погодити (П3).

## 10. Бойове середовище

1. **Новий проєкт Supabase для продакшну** — тариф Pro, $25 на місяць, тому створюєте ви або явно дозволяєте агенту. https://supabase.com/dashboard → **New project:** назва `CookingApp prod`, регіон — Європа (Frankfurt), пароль бази згенерувати й зберегти в менеджері паролів.
2. Напишіть агенту «бойовий проєкт створено» — він застосує міграції, розгорне шість функцій і завантажить базу рецептів.
3. Повторіть у новому проєкті:
   - **Authentication → Sign In / Providers → Allow anonymous sign-ins** — увімкнути;
   - розділ 2, кроки 3–5 (SMTP, шаблони, ліміт листів);
   - розділ 3, кроки 2 і 5 (провайдери Apple і Google);
   - секрети функцій: `GEMINI_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`, `PUSH_WEBHOOK_SECRET`, `PUSH_MODE`, `RESEND_API_KEY`, `REPORT_NOTIFY_TO`, `REPORT_NOTIFY_FROM`, `REPORT_WEBHOOK_SECRET`, `FIREBASE_PROJECT_NUMBER`, за потреби `APP_CHECK_MODE`. Випадкові рядки згенеруйте нові, не ті, що на проєкті розробки;
   - два вебхуки бази даних (розділ 5, крок 2; розділ 7, крок 3);
   - у RevenueCat — вебхук на адресу нового проєкту: `https://<ref бойового проєкту>.supabase.co/functions/v1/revenuecat` (розділ 4, крок 8);
   - **Database → Backups → Point in Time Recovery** — увімкнути, якщо бюджет дозволяє (від $100 на місяць додатково). Без нього є щоденні копії за 7 днів.
4. **Google AI Studio → API keys → Create API key:** окремий ключ для продакшну на платному тарифі, зі своїм бюджетом (розділ 1). Він і йде в секрет `GEMINI_API_KEY` бойового проєкту.
5. У EAS для середовища **production** замініть `SUPABASE_URL` і `SUPABASE_PUBLISHABLE_KEY` на значення бойового проєкту (**Project Settings → API Keys**).
6. **Перейменувати проєкт розробки** (ПЛ4): **Project Settings → General → Project name** → `CookingApp dev`. Зараз у назві ваша пошта.

## 11. Магазини

1. **Назва застосунку** (питання 9). Перевірити, що вона вільна: пошук в App Store і Google Play, спроба створити запис у кроці 2 (App Store Connect не дасть зайняту назву), торговельні марки в класах 9 і 42 — https://www.tmdn.org/tmview (ЄС і світ), https://tmsearch.uspto.gov (США), https://sis.nipo.gov.ua (Україна). Від назви залежать іконка, заставка й сторінки магазинів.
2. **Записи застосунку:**
   - **App Store Connect → Apps → + → New App:** платформа iOS, назва, основна мова, Bundle ID `com.yarapps.cookingapp` (з'являється у списку після розділу 3, крок 1), SKU `cookingapp`.
   - **Google Play Console → Create app:** назва, мова за замовчуванням, тип App, Free.
3. **Юридичні сторінки на вашому домені:** умови користування, політика конфіденційності, сторінка «Як видалити акаунт» (Google Play вимагає вебпосилання на видалення акаунта й даних). Агент зробить чернетки зі списком даних, які збирає застосунок; остаточні тексти — за юристом.
4. **Юрист:** перевірити умови й політику, а також використання рецептів бази за ліцензією CC BY-SA (підписи авторів і джерел у застосунку вже є).
5. **Анкети про дані:** **App Store Connect → App Privacy** і **Play Console → App content → Data safety**. Що збирається: пошта акаунта, профіль, рецепти, коментарі й фото користувачів, аналітика Firebase, звіти про збої Crashlytics, push-токени, покупки через RevenueCat. Рекламного ідентифікатора немає. Агент підготує відповіді на кожне питання анкет — попросіть.
6. **Вікова категорія:** **App Store Connect → App Information → Age Rating** і **Play Console → App content → Content rating**. В обох анкетах позначити, що є вміст користувачів, і описати модерацію: скарги, блокування авторів, видалення вмісту, автоперевірка перед публікацією.
7. **Сторінки магазинів чотирма мовами** (uk, en, de, pt-BR): назва, підзаголовок, опис, ключові слова, знімки екрана (iPhone 6,9″ і телефон Android — обов'язкові). Тексти й знімки агент підготує з тестової збірки.
8. **Закрите тестування:**
   - **TestFlight:** напишіть агенту — він надішле збірку `production` в App Store Connect. Внутрішні тестувальники (**Users and Access**) отримують її одразу, зовнішні — після перевірки Apple.
   - **Google Play → Test and release → Testing → Closed testing:** створити доріжку й завантажити збірку `.aab`. Для особистих акаунтів, створених після листопада 2023 року, Google вимагає закритий тест із щонайменше 12 тестувальниками протягом 14 днів до виходу в продакшн; чинні умови — на сторінці **Dashboard** у Play Console.
9. Після першого завантаження в Play Console поверніться до розділу 3, крок 4 (клієнт Android із SHA-1 ключа Google Play), розділу 4, крок 5 і розділу 8, крок 1.
10. **Google Play → App content → Foreground service permissions:** оголосити `FOREGROUND_SERVICE_SPECIAL_USE`. Опис: «таймери готування, які запустив користувач, із відліком у сповіщенні, доки їх не завершать». Google попросить коротке відео з постійним сповіщенням — агент запише його з емулятора.
11. **Google Play → App content → Exact alarm permission** (з'являється після першого завантаження збірки): оголосити `USE_EXACT_ALARM`, категорія — таймер (ПЛ13). Пояснення: «сповіщення «час вийшов» для таймерів готування, які запустив користувач; запізнення означає перетриману страву». Якщо рецензент відмовить, напишіть агенту: він прибере дозвіл, і сповіщення на Android знову приходитиме із запізненням до пів хвилини.

## 12. Перед поданням

1. **Аналітика.** Напишіть агенту «перевір події»: він пройде застосунок на тестовій збірці й звірить у **Firebase → Analytics → DebugView**, що кожна подія з каталогу прийшла з правильними властивостями.
2. **Тексти.** Вичитати аркуш [texts-review.md](texts-review.md) і дати його носіям en, de і pt-BR; підтвердити припущення в групах «Тексти» й «Поведінка» в [owner-questions.md](owner-questions.md).
3. **Рецепти.** Перевірити очима або приготувати 21 рецепт з аркуша `scripts/recipe-base/owner-review.md` і переглянути еталонні рецепти та їхні переклади (П4).
4. **Подання:** в App Store Connect — **Add for Review**; у Play Console — **Production → Create new release** з поетапним випуском (почати з 10–20 %).
