# Що зробити руками в сторонніх сервісах до релізу

Покрокова інструкція для власника. Тут лише те, що агент зробити не може: вхід у ваші акаунти, оплата, юридичні рішення, згода на нові пакети. Коди в дужках (ПЛ5, Т28…) ведуть до [owner-questions.md](owner-questions.md), де описано, що зараз стоїть на місці кожного пункту.

**Ключі й паролі ніколи не надсилайте в чат.** Ключ сервісу кладеться в одне з двох місць: секрети серверних функцій Supabase (**Edge Functions → Secrets**) або файл `.env.local` на машині, де запускається конвеєр бази рецептів. Агенту достатньо написати «ключ додано».

Порядок нижче — від того, що розблоковує найбільше. Розділи 1–8 можна робити на проєкті розробки вже зараз; 9–12 — ближче до релізу.

---

## 0. Акаунти, які знадобляться

| Сервіс | Навіщо | Вартість |
|---|---|---|
| Google AI Studio (aistudio.google.com) | AI (Gemini): розкладання, генерація, переклад, модерація | Платний тариф, оплата за використання: на безкоштовному запити йдуть на покращення продуктів Google |
| Apple Developer Program | Збірки iOS, TestFlight, App Store, вхід через Apple, push | $99 на рік |
| Google Play Console | Android, закрите тестування, Google Play | $25 одноразово |
| Expo (expo.dev) | Збірки EAS, ключі push | Безкоштовний тариф підходить для початку |
| RevenueCat | Підписки | Безкоштовно до $2 500 доходу на місяць |
| Resend (resend.com) | Листи з кодом входу й листи про скарги | Безкоштовно до 3 000 листів на місяць |
| Домен (будь-який реєстратор) | Політика конфіденційності, умови, сторінка видалення акаунта, адреса відправника листів | ~$10–20 на рік |

---

## 1. AI-постачальник (ПЛ5) — зроблено на проєкті розробки

Ключ `GEMINI_API_KEY` додано (06.12.2026), функції `ai` і `moderation` ходять до Gemini (`ai_settings.provider` = `gemini:gemini-3.1-flash-lite`). Розкладання, генерацію, переклад і скасування з поверненням ліміту перевірено наживо.

Що лишилось:

1. **Google AI Studio → Billing:** переконайтесь, що ключ на платному тарифі, і поставте бюджет або сповіщення про витрати (наприклад, $20 на місяць на час розробки).
2. **Поріг для «Готово»** (ПЛ5): яку частку еталонних рецептів ви приймаєте без правок після розкладання, наприклад 80 %. І хто оцінює.
3. Для бойового проєкту (розділ 10) той самий секрет `GEMINI_API_KEY` треба додати і там.

---

## 2. Supabase: вхід без акаунта (ПЛ1) — зроблено

Анонімний вхід увімкнено (06.12.2026), `npm run db:check-rls` пройшов: 13 з 13 перевірок. На бойовому проєкті (розділ 10) перемикач треба ввімкнути ще раз.

## 3. Листи з кодом входу (ПЛ2)

1. **Resend → Domains → Add domain** (ваш домен) і додайте записи DNS, які покаже Resend. Без домену листи йдуть лише на вашу власну адресу.
2. **Resend → API Keys → Create API key** (права «Sending access»).
3. **Supabase → Authentication → Emails → SMTP Settings → Enable custom SMTP:** host `smtp.resend.com`, порт `465`, user `resend`, password — ключ із кроку 2, адреса відправника — на вашому домені.
4. **Supabase → Authentication → Emails → Templates:** у шаблонах **Confirm sign up**, **Magic Link** і **Change Email Address** замінити посилання на код `{{ .Token }}`. Тексти шаблонів агент може підготувати чотирма мовами — попросіть.

## 4. Вхід через Apple і Google (ПЛ3)

Пакети `expo-apple-authentication` і `@react-native-google-signin/google-signin` встановлено й підключено в коді (06.12.2026). Лишилось налаштувати сервіси.

1. **Apple Developer → Certificates, Identifiers & Profiles → Identifiers → `com.yarapps.cookingapp` → Sign in with Apple** — увімкнути.
2. **Supabase → Authentication → Sign In / Providers → Apple** — увімкнути, у Client IDs вписати `com.yarapps.cookingapp`. Ключ і Team ID для веб-входу не потрібні: застосунок входить системним вікном Apple.
3. **Google Cloud Console** (проєкт Firebase) **→ APIs & Services → OAuth consent screen** — заповнити назву, адресу підтримки й домен політики. Потім **Credentials → Create OAuth client ID** тричі: Web application, iOS (bundle ID `com.yarapps.cookingapp`), Android (package name `com.yarapps.cookingapp` і SHA-1 ключа підпису: його покаже `eas credentials` після першої збірки, див. розділ 9; для Google Play — ще SHA-1 з Play Console → App integrity).
4. **Supabase → Authentication → Sign In / Providers → Google:** увімкнути; у Client IDs вписати через кому ID клієнтів Web, iOS і Android (Web — першим); у Client Secret — секрет клієнта Web; увімкнути **Skip nonce checks** (iOS-вхід Google кладе в токен nonce, якого застосунок не знає).
5. **ID клієнтів у збірку.** У `.env.local` (для розробки) і в змінні середовища EAS (для збірок, розділ 9) додати:
   - `GOOGLE_WEB_CLIENT_ID` — ID клієнта Web;
   - `GOOGLE_IOS_CLIENT_ID` — ID клієнта iOS.
   Вони не секретні. Після цього потрібна нова збірка: iOS бере з ID схему адреси для повернення з вікна Google.
6. Напишіть агенту «Google і Apple налаштовано» — він перевірить вхід на емуляторі й симуляторі.

## 5. Підписки: RevenueCat і магазини (ПЛ8, ПЛ9)

1. Пакет `react-native-purchases` встановлено й підключено (06.12.2026). Збірка розробки ходить у Test Store RevenueCat (`REVENUECAT_TEST_STORE_KEY` у `.env.local`), випускова — у магазин платформи (`REVENUECAT_IOS_KEY`, `REVENUECAT_ANDROID_KEY`; для збірок EAS — у змінні середовища, розділ 9).
2. **App Store Connect → ваш застосунок → Subscriptions:** група підписок; тижнева з вступною пропозицією на перший тиждень і річна. Ціни — з рішення питання 6; ціни для України й Бразилії ще треба вирішити.
3. **App Store Connect → Users and Access → Integrations → In-App Purchase** — створити ключ і завантажити його в **RevenueCat → Apps → iOS app**. Вступити в **App Store Small Business Program** (комісія 15 % замість 30 %).
4. **Google Play Console → Monetize → Subscriptions:** ті самі два плани. **Google Cloud → Service accounts:** ключ JSON із доступом до Play Console → завантажити в **RevenueCat → Apps → Android app**.
5. **RevenueCat → Products:** прив'язати товари магазинів до доступу `cookingapp_pro` і до пропозиції `default`.
6. **Вебхук (ПЛ9):** придумайте довгий випадковий рядок → **Supabase → Edge Functions → Secrets:** `REVENUECAT_WEBHOOK_AUTH`. **RevenueCat → Integrations → Webhooks:** URL `https://agfwiehbjcdpdykafkoa.supabase.co/functions/v1/revenuecat`, у полі Authorization — той самий рядок.
7. Напишіть агенту: він перевірить тестову подію й увімкне `ai_settings.require_subscription`.

## 6. Push-сповіщення (ПЛ10)

Усе безкоштовне. Функція Supabase `push` (працює на безкоштовному тарифі) надсилає сповіщення через Expo Push, який теж безкоштовний; окремий платний сервіс розсилки не потрібен. Ключі APNs (Apple) і FCM (Firebase) платформи вимагають за будь-якого способу, вони безкоштовні.

1. Довгий випадковий рядок → **Supabase → Edge Functions → Secrets:** `PUSH_WEBHOOK_SECRET`; там же `PUSH_MODE` = `live`.
2. **Supabase → Database → Webhooks → Create:** на `INSERT` у таблицю `notifications`, тип «Supabase Edge Functions», функція `push`, метод POST, заголовок `x-push-secret` з тим самим рядком.
3. **iOS:** у терміналі `eas credentials` → iOS → Push Notifications → дозволити EAS створити ключ APNs (потрібен вхід в Apple Developer).
4. **Android:** **Firebase → Project settings → Service accounts → Generate new private key** → `eas credentials` → Android → Google Service Account → FCM V1 → завантажити цей файл. Файл не класти в репозиторій.
5. **Іконка сповіщень Android.** Android малює маленьку іконку сповіщення лише силуетом: потрібен білий знак на прозорому тлі, PNG 96 × 96. Зараз її немає, тож сповіщення таймерів і постійне сповіщення F9 показують стандартну іконку (перевірено на емуляторі 07.12.2026). Покладіть файл у `assets/images/notification-icon.png` і скажіть агенту: він пропише його в `expo-notifications` (`icon`) і в notifee (`smallIcon`).

## 7. Листи про нові скарги (ПЛ12)

1. Ключ Resend з розділу 3 підходить і тут.
2. **Supabase → Edge Functions → Secrets:** `RESEND_API_KEY` — ключ; `REPORT_NOTIFY_TO` — адреса команди (кілька — через кому); `REPORT_WEBHOOK_SECRET` — довгий випадковий рядок; `REPORT_NOTIFY_FROM` — адреса на вашому домені.
3. **Supabase → Database → Webhooks → Create:** на `INSERT` у таблицю `reports`, функція `report-notify`, POST, заголовок `x-report-secret` з тим самим рядком.

## 8. База рецептів (ПЛ7)

1. **Дозвіл** на збір із Koch-Wiki, Wikibooks і Wikilivros через їхній API (CC BY-SA, пауза 0,5 с між запитами) — напишіть «дозволяю».
2. **Контакт для User-Agent — зроблено (06.12.2026).** Wikimedia приймає електронну адресу або сайт. Адреса лежить у `.env.local` (`RECIPE_BASE_CONTACT`), у репозиторій і в застосунок вона не потрапляє; щоб змінити, поміняйте рядок там.
3. **Supabase → Project Settings → API Keys → Secret keys** — скопіюйте ключ `sb_secret_…` (якщо його немає, **Add new secret key**, назва — наприклад, `recipe-base`) у файл `.env.local` у корені проєкту на вашій машині: `SUPABASE_SERVICE_ROLE_KEY=sb_secret_…`. Це новий вигляд колишнього ключа service_role: він так само обходить RLS, тому лише для конвеєра на вашій машині, ніколи не в застосунок і не в чат. Старий ключ service_role, якщо потрібен, — на вкладці **Legacy API Keys**; підходить будь-який із двох. Там же `GEMINI_API_KEY=…` (той самий ключ, що в секретах Supabase) і `RECIPE_BASE_AI_PROVIDER=gemini:gemini-3.1-flash-lite`. Файл не потрапляє в git.
4. Скажіть агенту — він зробить пробний прогін на 20 рецептах, покаже аркуш перевірки, а потім повний.

## 8а. Перевірка справжності застосунку: Firebase App Check (план 5.5)

Безкоштовно. Код готовий: застосунок надсилає токен App Check з кожним AI-запитом, функція `ai` його перевіряє. Поки секрету `FIREBASE_PROJECT_NUMBER` немає, перевірка вимкнена й нічого не змінює.

1. **Firebase → App Check → Apps:**
   - Android-застосунок → **Play Integrity** → зареєструвати. Потрібен SHA-256 ключа підпису: з `eas credentials` (розділ 9) і з Play Console → App integrity.
   - iOS-застосунок → **App Attest** (і **DeviceCheck** як запасний) → зареєструвати. Для DeviceCheck потрібен ключ із Apple Developer → Keys → DeviceCheck (той самий ключ можна зробити разом з APNs).
2. **Збірки розробки** відповідають токеном debug-провайдера. Запустіть збірку розробки, знайдіть у нативному журналі рядок з debug-токеном (Android: `adb logcat | grep -i "debug token"`, iOS: консоль Xcode) і додайте його в **Firebase → App Check → Apps → ⋮ → Manage debug tokens**. Без цього збірка розробки не пройде перевірку, коли її ввімкнуть.
3. **Скажіть агенту** розгорнути свіжу функцію `ai` на проєкті розробки: зараз там версія без перевірки App Check (код у репозиторії вже є; у бойовий проєкт вона піде разом з усіма функціями, розділ 10).
4. **Firebase → Project settings → General → Project number** → **Supabase → Edge Functions → Secrets:** `FIREBASE_PROJECT_NUMBER` = це число. Відтоді перевірка в режимі спостереження: недійсні токени лише пишуться в журнал функції (`ai.appCheck refused a token`), запити проходять.
5. Через тиждень-два спостереження, коли в журналі майже немає відмов від справжніх збірок, додайте секрет `APP_CHECK_MODE` = `enforce`: запит без дійсного токена отримає `unauthorized`. Повернути спостереження — видалити секрет; вимкнути — `APP_CHECK_MODE` = `off`.

---

## 9. Збірки (EAS)

1. У терміналі: `npx eas login` (вхід в акаунт Expo).
   Потім **expo.dev → проєкт → Environment variables** (середовища preview і production): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_IOS_CLIENT_ID`, `REVENUECAT_IOS_KEY`, `REVENUECAT_ANDROID_KEY` — значення ті самі, що в `.env.local` (для production — з бойового проєкту). `REVENUECAT_TEST_STORE_KEY` — лише для збірок розробки. Без цих змінних збірка EAS не бачить `.env.local`.
2. Напишіть агенту — він запустить перші збірки `preview` для iOS і Android. Під час першої iOS-збірки EAS попросить вхід в Apple Developer, щоб створити сертифікати й профілі; дозвольте.
3. **iPhone:** зареєструвати пристрій для тестових збірок — `eas device:create`, або одразу TestFlight (розділ 11).
4. **Ручна перевірка на справжніх пристроях** (П5): таймери у фоні й сповіщення «Готово» / «+1 хв», коли застосунок вивантажено; Live Activity (iOS) і постійне сповіщення (Android) — після фази 5.

## 10. Бойове середовище

1. **Новий проєкт Supabase для продакшну** — платний (тариф Pro), тому створюєте ви або явно дозволяєте агенту. Регіон — найближчий до користувачів (Європа).
2. Після створення агент застосує всі міграції й розгорне функції. Вам — повторити в новому проєкті:
   - розділ 2 (анонімний вхід), розділ 3 (SMTP і шаблони);
   - розділ 4, крок 4 (провайдери Apple і Google);
   - усі секрети: `OPENAI_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`, `PUSH_WEBHOOK_SECRET`, `PUSH_MODE`, `RESEND_API_KEY`, `REPORT_NOTIFY_TO`, `REPORT_NOTIFY_FROM`, `REPORT_WEBHOOK_SECRET`, `FIREBASE_PROJECT_NUMBER` і за потреби `APP_CHECK_MODE` (розділ 8а);
   - вебхуки баз даних із розділів 6 і 7, вебхук RevenueCat на новий URL;
   - **Database → Backups:** увімкнути відновлення на момент часу (PITR), якщо бюджет дозволяє.
3. **Google AI Studio:** окремий ключ Gemini для продакшну й свій бюджет витрат; секрет `GEMINI_API_KEY` у бойовому проєкті.
4. **Перейменувати** проєкт розробки на «CookingApp dev» (ПЛ4): зараз у назві ваша пошта.

## 11. Магазини

1. **Назва застосунку** (питання 9): перевірити зайнятість в App Store Connect і Play Console та торговельні марки (EUIPO, USPTO, WIPO, Укрпатент). Від назви залежать іконка, заставка й сторінки.
2. **App Store Connect → My Apps → +:** запис застосунку з bundle ID `com.yarapps.cookingapp`. **Google Play Console → Create app.**
3. **Юридичні сторінки на вашому домені:** умови користування, політика конфіденційності, сторінка «Як видалити акаунт» (Google Play вимагає вебпосилання на видалення акаунта й даних). Тексти готує юрист; агент може зробити чернетку зі списком даних, які збирає застосунок.
4. **Юрист** (план 6.2): ліцензія CC BY-SA для рецептів бази й підписи авторів, умови, політика.
5. **Анкети про дані:** App Store — App Privacy, Google Play — Data safety. Що збирається: пошта акаунта, профіль, рецепти, коментарі й фото користувачів, аналітика Firebase, звіти про збої Crashlytics, push-токени, покупки через RevenueCat. Агент може підготувати відповіді — попросіть.
6. **Вікова категорія** й опис модерації користувацького вмісту (скарги, блокування й видалення вже є в застосунку).
7. **Сторінки магазинів чотирма мовами:** опис, ключові слова, знімки екрана. Тексти й знімки агент може підготувати з тестової збірки.
8. **Закрите тестування:** TestFlight (внутрішні тестувальники одразу, зовнішні — після перевірки Apple) і закрита доріжка Google Play. Для нових особистих акаунтів Google Play вимагає закритий тест із певною кількістю тестувальників протягом двох тижнів до виходу в продакшн; чинні умови перевірте в Play Console перед поданням.
9. **Google Play → App content → Foreground service permissions:** оголосити `FOREGROUND_SERVICE_SPECIAL_USE` — «таймери готування, які запустив користувач, із відліком у сповіщенні, доки їх не завершать»; Google може попросити коротке відео з застосунку (постійне сповіщення з таймерами). Агент може його записати з емулятора.
10. **Google Play → App content → Exact alarm permission** (з'являється після першого завантаження збірки): оголосити `USE_EXACT_ALARM`, категорія — таймер. Пояснення: «сповіщення «час вийшов» для таймерів готування, які запустив користувач; запізнення означає перетриману страву». Рішення власника 07.12.2026 (ПЛ13). Google Play дає цей дозвіл застосункам, де будильник чи таймер — основна функція. Якщо рецензент відмовить, дозвіл прибирається з `plugins/withTimerForegroundService.js`, і сповіщення знову приходитиме із запізненням.
11. **Ціни для України й Бразилії** (питання 6) — задати в обох магазинах.

## 12. Перед поданням

1. **Firebase → Analytics → DebugView:** пройти застосунок на тестовій збірці; агент звірить, що кожна подія з каталогу прийшла з правильними властивостями (план 6.6).
2. **Вичитати** тексти, які написав агент, і підтвердити припущення в поведінці (групи «Тексти» й «Поведінка» в [owner-questions.md](owner-questions.md)); тексти по екранах і питання до них — в аркуші [texts-review.md](texts-review.md), його варто дати носіям en, de і pt-BR; перевірити еталонні рецепти й переклади (П4).
3. Подання в обох магазинах і поетапний випуск (план 6.8).
