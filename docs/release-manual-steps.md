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
| Домен | Будь-який реєстратор | Політика конфіденційності, умови, сторінка видалення акаунта ([store-submission.md](store-submission.md), розділ 2) | ~$10–20 на рік |

---

## 1. AI: тариф і бюджет

1. Відкрийте https://aistudio.google.com → **API keys** і знайдіть ключ, який стоїть у секретах Supabase (`GEMINI_API_KEY`). У стовпці **Plan** має бути платний тариф. На безкоштовному запити йдуть на покращення продуктів Google, а ліміти низькі. Якщо тариф безкоштовний — **Set up billing** біля ключа.
2. **Google Cloud Console → Billing → Budgets & alerts → Create budget:** проєкт цього ключа, сума — наприклад, $20 на місяць на час розробки, сповіщення на 50, 90 і 100 %.

## 2. Листи з кодом входу — не потрібно

У першому релізі входу поштою немає, лише Apple і Google (рішення від 08.12.2026). Власний SMTP, шаблони листів і домен для входу не налаштовуємо. Коли вхід поштою повернеться, агент допише сюди кроки.

## 3. Вхід через Apple і Google (ПЛ3)

Код готовий. Доки сервіси не налаштовано, кнопки показують помилку.

**Спільне для обох:** **Supabase → Authentication → Sign In / Providers**, розділ **User Signups:** увімкнути **Allow manual linking** → **Save**. Без цього вхід не прив'яжеться до анонімного акаунта, з яким людина вже користувалася застосунком (A4).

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
   | Android | Той самий package name, SHA-1 ключа Google Play | Після першого завантаження в Play Console ([store-submission.md](store-submission.md), розділ 6) |

   Для кожного ключа підпису — окремий клієнт Android. SHA-1 ключа розробки:

   ```bash
   keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android | grep SHA1
   ```

   SHA-1 ключа EAS покаже `npx eas-cli credentials -p android`; ключа Google Play — **Play Console → Цілісність додатка → Перейти в розділ «Захищено за допомогою Google Play» → розгорнути «Захист Google Play» → Керуйте підписуванням додатків у Google Play**, блок «Ключ підпису додатка», SHA-1.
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
| Ціна для США | $2.99; вступна знижка — перший тиждень $0.99; знижка повернення — тиждень $0.99 | $39.99 |

Знижок на тижневий план дві (рішення від 08.12.2026, [J-system.md](06-interactions/J-system.md), J1): **вступна** — на першу оплату, один раз; **знижка повернення** — тим, чия підписка закінчилась щонайменше 30 днів тому, не більше двох разів. Застосунок сам перевіряє «30 днів» і «двічі», а магазин має лише мати саму пропозицію. Якщо пропозиції повернення в магазині немає, картка показує звичайну ціну, нічого не ламається.

Спершу потрібні записи застосунку в обох магазинах ([store-submission.md](store-submission.md), розділи 3.1 і 4.1).

1. **App Store Connect → Business → Agreements:** підписати **Paid Apps Agreement**, заповнити банківські й податкові дані. Без цього підписки не завантажуються навіть у тестовому середовищі.
2. **App Store Connect → застосунок → Monetization → Subscriptions → Create subscription group:** назва `CookMore Pro` (її бачать користувачі в налаштуваннях підписок iOS). У групі — дві підписки:
   - `cookingapp_pro_weekly`: тривалість 1 week, ціна $2.99. **Subscription Prices → + → Create Introductory Offer:** усі країни, тип **Pay as you go**, тривалість 1 week, ціна $0.99.
   - У `cookingapp_pro_weekly` ще **Win-Back Offers → Create Win-Back Offer** (працює на iOS 18 і новіших):
     - **Reference Name** — `Winback week`, **Offer ID** — `winback_week`;
     - **Eligibility:** оплачена підписка — від 1 тижня; час від останньої підписки — від 1 місяця (те саме правило, що в застосунку); час між пропозиціями — від 1 місяця;
     - тип **Pay as you go**, тривалість 1 week, ціна $0.99, усі країни;
     - показ пропозиції в самому App Store, якщо консоль його пропонує, можна лишити вимкненим. Ліміт «не більше двох разів» Apple не задає, його рахує застосунок, тож у App Store людина може побачити знижку й утретє.
   - `cookingapp_pro_yearly`: тривалість 1 year, ціна $39.99.
   - **Порядок у групі** (Subscription Group → **Edit Subscription Levels**): річна — рівень 1, тижнева — рівень 2. Перехід з тижневої на річну Apple тоді проводить як підвищення, одразу.
   - **Назва групи** (сторінка групи → **Display Name and Description → Create**), для кожної з чотирьох мов: **Subscription Group Display Name** — `Pro`, **App Name Display Options** — **Use App Name**. Цю назву людина бачить у Параметрах → Підписки. Назва застосунку підставиться сама, коли питання 9 закриють.
   - **Щоб RevenueCat побачив підписки**, кожна має бути в стані **Ready to Submit**, не **Prepare for Submission** чи **Missing Metadata**. Для цього в неї мають бути ціна, назва й опис хоча б однією мовою та знімок для рецензента, а в групи — назва. До того ж має діяти **Paid Apps Agreement** (крок 1). Після переходу в **Ready to Submit** Apple віддає товари в тестове середовище протягом кількох годин, іноді до доби. Подавати підписки на рецензію для цього не треба.

   **Що заповнити на сторінці кожної підписки** (блоки йдуть згори вниз):

   - **Subscription Duration:** 1 Week або 1 Year.
   - **Subscription Prices → Add Subscription Price:**
     1. Країна — **United States (USD)**, ціна — $2.99 для тижневої або $39.99 для річної → **Next**.
     2. Apple покаже ціни для решти країн, перераховані з долара. Їх лишити як є → **Next** → **Confirm**.
     3. Україну й Бразилію змінити потім через **All Prices and Currencies** (крок 7).
     4. Лише після цього в блоці з'явиться кнопка вступної пропозиції. У тижневій вона потрібна (див. вище), у річній — ні.
   - **Retention Messaging** — повідомлення й знижка для тих, хто скасовує підписку в налаштуваннях iOS (рішення від 08.12.2026, J1, «Утримання при скасуванні»). Коду в застосунку для цього немає. Повідомлення одне на обидві підписки, а знижка в кожної своя.
     1. На сторінці тижневої підписки **Add Retention Message → Create New**. **Reference Name** — `Cancel · kitchen gets smaller` (людина його не бачить).
     2. Заголовок і текст для кожної з чотирьох мов:

        | Мова | Заголовок | Текст |
        |---|---|---|
        | Ukrainian | Твоя кухня без Pro стане меншою | Готування без обмежень, AI-рецепти й книга без ліміту зникнуть разом із підпискою. Подумай, перш ніж скасовувати. |
        | English (U.S.) | Your kitchen gets smaller without Pro | Unlimited cooking, AI recipes and a book without limits go away with your subscription. Think it over before you cancel. |
        | German | Ohne Pro wird deine Küche kleiner | Unbegrenztes Kochen, KI-Rezepte und ein Buch ohne Limit enden mit dem Abo. Überleg es dir, bevor du kündigst. |
        | Portuguese (Brazil) | Sem o Pro, sua cozinha fica menor | Cozinhar sem limites, receitas com IA e um livro sem limite acabam com a assinatura. Pense bem antes de cancelar. |

        Ліміти — 66 символів на заголовок і 144 на текст; найдовші тут 37 і 120. Ціни, знижки й слово «пропозиція» в заголовок і текст не дописуйте: такі повідомлення App Review відхиляє. Переклади en, de і pt-BR зробив агент, їх варто вичитати разом із [texts-review.md](texts-review.md).
     3. Картинку не додавати: знижку отримує кожен, хто має на неї право, а для них Apple однаково показує знижку замість картинки.
     4. **Retention Offers → Create Offer** на тижневій підписці:
        - **Reference Name** — `Retention week 4x half`, **Offer Identifier** — `retention_week`;
        - тип **Pay as you go**, тривалість **4 weeks**, ціна **$1.49** (Apple перерахує її для інших країн);
        - **Paid Subscription Duration** — від 1 місяця;
        - **Wait Between Offers** — 6 місяців;
        - країни — усі, де продається підписка.

        Людина платить 4 тижні по $1.49, з п'ятого тижня — знову $2.99.
     5. На сторінці річної підписки **Add Retention Message → Select Existing:** те саме повідомлення з кроку 1. Далі **Retention Offers → Create Offer:**
        - **Reference Name** — `Retention year half`, **Offer Identifier** — `retention_year`;
        - тип **Pay as you go**, тривалість **1 year**, ціна **$19.99**;
        - **Paid Subscription Duration** — від 1 року;
        - **Wait Between Offers** — 6 місяців;
        - країни — усі.
     6. Прив'язати кожну знижку до повідомлення на сторінці своєї підписки. Сама собою створена знижка не показується.
     7. **Submit for Review**. Повідомлення проходить рецензію окремо від застосунку. Схвалену версію змінити не можна: правка створює нову версію, а стара працює, доки нову не схвалять.
     8. Перевірка: тестовий акаунт **Sandbox** на iPhone, купити тижневу підписку в тестовій збірці, далі **Параметри → Apple ID → Підписки → Скасувати**. Має з'явитися повідомлення. Знижку воно покаже, лише якщо тестовий акаунт має на неї право, тобто «оплатив» щонайменше місяць. У Sandbox продовження йдуть прискорено, тож чекати доведеться менше, ніж насправді; скільки саме — показує **Параметри → App Store → Sandbox Account → Subscription Renewal Rate**.
   - **Display Name and Description → Add**, для кожної з чотирьох мов. Мова в App Store Connect, далі назва й опис:

     | Мова | Тижнева, назва | Річна, назва | Опис (однаковий для обох) |
     |---|---|---|---|
     | Ukrainian | Pro · тиждень | Pro · рік | Готування без обмежень, AI і книга без ліміту |
     | English (U.S.) | Pro · Weekly | Pro · Yearly | Unlimited cooking, AI and an unlimited recipe book |
     | German | Pro · wöchentlich | Pro · jährlich | Unbegrenzt kochen, KI und ein Rezeptbuch ohne Limit |
     | Portuguese (Brazil) | Pro · semanal | Pro · anual | Cozinhe sem limites, com IA e livro sem limite |

     Ліміти Apple — 35 символів на назву й 55 на опис, тексти в них вкладаються. Назву застосунку в текст не вписано, бо вона ще робоча (питання 9). Тексти склав агент зі слів пейвола: їх варто вичитати разом із [texts-review.md](texts-review.md).
   - **Review Information:** знімок екрана J1 (пейвол) з будь-якого iPhone, не менше 640 × 920. У **Review Notes** — одне речення англійською: `The paywall opens after onboarding or from Settings → Subscription; purchases go through RevenueCat.` Знімок агент зробить із тестової збірки.
   - Тексти, ціна й знімок заповнені — статус підписки зміниться на **Ready to Submit**. На рецензію підписки підуть разом із першою версією застосунку (розділ 12).
3. **App Store Connect → Users and Access → Integrations → In-App Purchase → Generate In-App Purchase Key** (без цього ключа RevenueCat не продасть знижку повернення): завантажити файл `.p8` (віддається один раз). **RevenueCat → Apps & providers → iOS-застосунок → In-app purchase key configuration:** завантажити файл, вписати Key ID та Issuer ID з тієї ж сторінки App Store Connect.
4. **App Store Small Business Program:** подати заявку на https://developer.apple.com/app-store/small-business-program/enroll — комісія 15 % замість 30 %. Чотири питання про «associated developer accounts» стосуються інших акаунтів Apple Developer, якими ви володієте більш ніж на 50 % або якими остаточно керуєте (і навпаки). Роль у чужій команді, наприклад роботодавця, не рахується. Якщо таких акаунтів немає — скрізь **No**. Якщо є — Apple попросить їхні Team ID і рахуватиме ліміт $1 млн доходу на всі разом.
5. **Google Play Console → застосунок → Monetize with Play → Products → Subscriptions → Create subscription.** Розділ відкривається лише після завантаження першої збірки ([store-submission.md](store-submission.md), розділ 6) і створення платіжного профілю. Підписка одна на обидва періоди: тиждень і рік — базові плани всередині неї. Щойно збережено хоч один базовий план, підписку вже не видалити, лише архівувати, тож ідентифікатор нижче має збігтися символ у символ.

   **Створення.** **Product ID** — `cookingapp_pro`. **Name** — `Pro` (до 55 символів). Період у назву не вписувати: його показує базовий план. Назву застосунку теж не вписувати — вона ще робоча (питання 9). У листі про оплату й у центрі підписок Google показує цю назву поруч із назвою застосунку. Слова на кшталт Free чи Trial і будь-яка ціна в назві не проходять перевірку. Мова цього першого поля — **English (United States)**: нею підписку побачать там, де перекладу немає, як і сторінку магазину. Якщо консоль уже зафіксувала іншу мову як типову, англійську додасте перекладом на наступному кроці, а типове поле заповніть `Pro` тією мовою. **Create.**

   **Subscription details** (**Edit subscription details**), згори вниз:

   - **Benefits → + Add benefit**, чотири рази, у цьому порядку. Людина бачить їх у вікні покупки Google Play і в центрі підписок, тож це ті самі чотири обіцянки, що на пейволі J1. Ліміт — 40 символів на рядок. Ціни, знижки й слова «безкоштовно» чи «пробний» не писати: вступна ціна доступна не всім, і такий рядок Google відхиляє. Рядки 1, 3 і 4 — текст пейвола (`paywall.benefits`). Рядок 2 скорочено: повне речення про AI довше за 40 символів.

     | Мова | 1. Готування | 2. AI | 3. Книга | 4. Покупки |
     |---|---|---|---|---|
     | English (U.S.) | Unlimited cooking | AI recipes, lanes and translation | As many recipes in your book as you like | Shopping from several recipes at once |
     | Ukrainian | Готування без обмежень | AI-рецепти, доріжки й переклад | Скільки завгодно рецептів у книзі | Покупки з кількох рецептів одразу |
     | German | Unbegrenzt kochen | KI: Rezepte, Bahnen, Übersetzung | Beliebig viele Rezepte im Buch | Einkaufen für mehrere Rezepte auf einmal |
     | Portuguese (Brazil) | Cozinhar sem limites | IA: receitas, faixas e tradução | Quantas receitas quiser no livro | Compras de várias receitas de uma vez |

     Найдовші рядки займають рівно 40 символів (англійський про книгу, німецький про покупки) — до них нічого не дописуйте. Переклади en, de і pt-BR зробив агент, їх варто вичитати разом із [texts-review.md](texts-review.md).
   - **Description** — для кожної з чотирьох мов, ті самі слова, що в описі підписки в App Store (крок 2). Усі коротші за 55 символів.

     | Мова | Опис |
     |---|---|
     | English (U.S.) | Unlimited cooking, AI and an unlimited recipe book |
     | Ukrainian | Готування без обмежень, AI і книга без ліміту |
     | German | Unbegrenzt kochen, KI und ein Rezeptbuch ohne Limit |
     | Portuguese (Brazil) | Cozinhe sem limites, com IA e livro sem limite |

   - **Мови.** **Manage translations:** додати Ukrainian, German і Portuguese (Brazil), якщо їх ще немає. У кожній мові назва — `Pro`, опис — з таблиці опису, переваги — з таблиці переваг. Далі не йти, доки заповнені всі чотири мови: інакше частину людей Google покаже підписку англійською.
   - **Icons** не додавати.
   - **Tax and compliance**, якщо блок показаний: цифровий вміст — підписка на можливості застосунку. Не товар із доставкою, не потокове відео, не музика і не новинне видання.
   - **Save changes.**

   **Базові плани.** **Add base plan.** Тип лише **Auto-renewing**. **Prepaid** і **Installments** не створювати: розстрочка в консолі пропонується для Бразилії, Франції, Італії й Іспанії, у продукті її немає.

   Спільне для обох планів:

   - **Grace period** — **7 days**. Для тижневого, якщо семи днів у списку немає, — найдовший пункт зі списку. Поки Google повторює невдалий платіж, людина лишається підписником. Пункт **None** не обирати: відмова картки одразу забере Pro.
   - **Account hold** — лишити число, яке консоль підставила сама (60 днів мінус пільговий період). Не скорочувати й не вимикати: інакше менше підписок відновлюється після невдалого платежу. Разом із пільговим періодом має бути щонайменше 30 днів. Поки триває утримання, доступу до Pro немає.
   - **Resubscribe** — увімкнено. Після закінчення підписки її можна купити знову, зокрема зі знижкою повернення.
   - **Billing plan and offer changes** — варіант, за якого новий план починається одразу, а вже оплачені дні лишаються за людиною. Зміну до наступної дати списання не відкладати: перехід із тижневої на річну в Apple теж одразу (крок 2, порядок у групі).
   - **Tags** на базовому плані лишити порожніми. Тег плану успадковують усі його пропозиції, тож `rc-ignore-offer` тут сховав би від RevenueCat і звичайну ціну.
   - **Manage country/region availability** — усі країни, разом із **New countries/regions**.
   - Ціна: **Update prices** → усі країни → **Set price**. Сума без податку, податок Google додає сам. США — з таблиці нижче; решту країн консоль перерахує. Ці ціни не переписувати, крім України й Бразилії в кроці 7.

   | Base plan ID | Billing period | Ціна США, без податку |
   |---|---|---|
   | `weekly` | Weekly | $2.99 |
   | `yearly` | Yearly | $39.99 |

   Кожен план — **Save**, потім **Activate**. Чернетка не продається.

   **Пропозиції.** Спершу дві на плані `weekly`: вступна і повернення. У річного їх немає. Це не два етапи однієї пропозиції: етапи йдуть підряд одній людині, а ці дві знижки — різним людям, тож у кожної свій критерій. Двічі **Add offer** → базовий план `weekly`. У кожної один етап. Третя знижка, утримання при скасуванні, створюється окремо нижче — і на тижневому плані, і на річному. Країни не звужувати: лишити ті самі, що в плану.

   **Критерії відповідності** — те, що на знімку. Спершу відкривається ліва колонка, пункт справа з'являється після наведення на лівий. Обирати так:

   | Пропозиція | Ліва колонка | Справа |
   |---|---|---|
   | Вступна, `intro` | **Нові й наявні підписники** | **Залучення нових користувачів** |
   | Повернення, `winback` | **Нові й наявні підписники** | **На розсуд розробника (у додатку)** |

   Решту пунктів цього меню не чіпати:

   - **Оновити** (теж під «Нові й наявні підписники») — для тих, хто вже підписаний і переходить на довший період. Перехід із тижневої на річну робить сам базовий план, окрема пропозиція для цього не потрібна.
   - **Пропозиція для утримання на рівні користувача** (під «Наявні підписники, які хочуть скасувати підписку») — її Google показує лише тим, кого ви вкажете через API. Такого коду в застосунку немає, тож цей пункт не обирати. Сусідній пункт, **на рівні когорти**, — це третя знижка, її кроки нижче.

   Далі по кожній пропозиції:

   - Вступна. **Offer ID** — `intro`. Критерій — **Залучення нових користувачів**: підпис у консолі «Користувачі, які оформлюють підписку вперше», відповідність перевіряє Google Play, тож один раз на цю підписку. Якщо після цього консоль питає уточнення, хто саме новий, — варіант про тих, хто ніколи не мав **цієї** підписки, не про «жодної підписки в додатку». **Tags** не додавати. **Phases → Add phase:** тип **Recurring payment** (повторювана оплата, не безкоштовний пробний період і не разовий платіж), **Billing periods** — 1, **Price override** — **Fixed amount** (фіксована сума, не відсоток знижки). США — $0.99 без податку, решту країн — **Update all prices**. Другої фази немає: з другого тижня списується ціна плану, $2.99.
   - Повернення. **Offer ID** — `winback`. Критерій — **На розсуд розробника (у додатку)**: кого пускати, вирішує застосунок (закінчилась щонайменше 30 днів тому, не більше двох разів), магазин це не перевіряє. Пропозицією можна скористатися лише в додатку. **Tags** — два, точно так: `winback` і `rc-ignore-offer`. Перший — за ним застосунок знаходить пропозицію; другий не дає RevenueCat продавати її за замовчуванням усім підряд. Фаза та сама, що у вступної: повторювана оплата, 1 період, фіксована сума $0.99.
   - Обидві — **Save**, потім **Activate**.

   **Третя знижка — утримання при скасуванні.** Її теж створюєте ви тут, у Play Console: ще дві пропозиції, `retention-week` і `retention-year`. Це не третій етап і не заміна `intro` чи `winback`. Застосунок для неї не змінюємо — після **Activate** вікно показує сам Google Play, коли людина скасовує підписку в магазині. Те саме, що Retention Messaging, який ви заповнюєте в App Store (крок 2): тижнева — 4 тижні за половину ціни, річна — наступний рік за половину. Знижка починається з наступного списання, не одразу.

   **Критерії відповідності:** ліворуч **Наявні підписники, які хочуть скасувати підписку**, справа **Пропозиція для утримання на рівні когорти**.

   Дві окремі пропозиції, по одній на план. У кожної один етап. У вікні **Додати етап** тип лишити **Регулярний платіж зі знижкою**. **Перевизначення ціни** тут одне — **Відносна знижка**. Відсоток на обох планах однаковий, **50%**: **Змінити всі відсоткові знижки** → 50. У США це $1.49 на тиждень і $19.99 на рік; в Україні й Бразилії теж вийде половина місцевої ціни, руками її в кроці 7 не переписувати. Різниця планів лише в полі **Розрахункові періоди**.

   | План | Offer ID | Періодів зі знижкою 50% | Скільки вже оплачено | Коли можна знову |
   |---|---|---|---|---|
   | `weekly` | `retention-week` | 4 | 30 днів | через 180 днів |
   | `yearly` | `retention-year` | 1 | 365 днів | через 180 днів |

   Спільне для обох:

   - Повторне отримання увімкнути, паузу між знижками — **180 днів**. Google рахує ці строки днями, місяці в полі не приймає; 30, 365 і 180 днів — це місяць, рік і 6 місяців із правила iOS. Шість місяців між знижками лишаються **припущенням** (J1).
   - **Tags** — лише `rc-ignore-offer`. Тега `winback` тут немає: інакше застосунок продасть цю знижку як повернення. `rc-ignore-offer` не дає RevenueCat підставити її звичайною ціною на пейволі.
   - Країни не звужувати. Дати початку й кінця пропозиції не ставити.
   - **Save**, потім **Activate**.

   У списку підписок обидва плани й усі чотири пропозиції (`intro`, `winback`, `retention-week`, `retention-year`) мають бути **Active**.

   **Пауза.** **Monetize with Play → Monetization setup → Subscription settings:** біля **Pause** лишити вимкненим; якщо вже увімкнено — **Disable** і **Save changes**. Пауза забирає Pro на свій строк, а в застосунку такої дії немає.
6. **Сервісний акаунт для RevenueCat:** покроково — https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials. Коротко: Google Cloud → проєкт `recipesbook-62e28` → увімкнути **Google Play Android Developer API** і **Google Play Developer Reporting API** → **IAM & Admin → Service accounts → Create**. На кроці **Permissions** ролі **Pub/Sub Editor** і **Monitoring Viewer** (якщо створення теми сповіщень потім впаде з помилкою доступу — замінити Editor на **Pub/Sub Admin**). Крок **Principals with access** пропустити. Далі **Keys → Add key → JSON**.

   **Play Console → Users and permissions → Invite new users.** Адреса — з поля `client_email` у JSON. Термін доступу не ставити. **Зробити цього користувача адміністратором** не вмикати. Дозволи потрібні в двох місцях, не в одному:

   - **Надайте дозволи для окремих додатків → Додати програму:** цей застосунок.
   - **Надайте дозволи на рівні облікового запису**, чотири галочки. Перші три — у групі **Додатки в Google Play → Надати доступ**. Четверта, **Керування сторінкою додатка**, може стояти в сусідній групі про сторінку магазину, не в цій:

     | Галочка в консолі |
     |---|
     | Перегляд інформації про додатки та завантаження пакетів звітів (лише читання) |
     | Перегляд фінансових даних, замовлень і відповідей на опитування про скасування |
     | Керування замовленнями та підписками |
     | Керування сторінкою додатка |

   Файл JSON — у **RevenueCat → Apps & providers → Android-застосунок → Service Account Credentials JSON** → **Save changes**. Червоний банер «Service account credentials need attention» одразу після завантаження — нормально: Google вмикає доступ до 36 годин. Щоб не чекати, у Play Console змініть опис будь-якої підписки, збережіть і поверніть назад, потім у RevenueCat **Check again**. **Google developer notifications → Connect to Google** натискати лише коли банер зник: підключення йде тим самим акаунтом і до перевірки JSON не проходить. Тему в полі **Select** можна лишити порожньою — RevenueCat створить її сам.

   Коли з'явиться зелене **Connected to Google**, скопіюйте **Topic ID** і вставте його в Play Console: **Monetize with Play → Monetization setup → Real-time developer notifications**, поле **Topic name**. Поруч у **Notification content** оберіть **Subscriptions, voided purchases, and all one-time products** → **Save changes**. Там само **Send test notification**. У RevenueCat замість «No notifications received» має з'явитися час останнього сповіщення. Галочку **Track new purchases from server-to-server notifications** не ставити: усі покупки йдуть через застосунок, а з увімкненою галочкою RevenueCat може записати ту саму покупку на інший акаунт.
7. **Ціни для України й Бразилії** (питання 6): магазини перераховують ціну самі, але для цих двох країн її варто знизити вручну приблизно на третину. Числа — ваше рішення; задаються в ціновій таблиці кожної підписки в обох магазинах, а також у вступній пропозиції, пропозиції повернення й в утриманні Apple ($1.49 і $19.99 — половина від ціни країни). Утримання Google — це 50% від ціни плану, тож після зміни ціни країни половина порахується сама.
8. **Вебхук (ПЛ9).** Згенеруйте випадковий рядок. **Supabase → Edge Functions → Secrets → Add new secret:** назва `REVENUECAT_WEBHOOK_AUTH`, значення — рядок. **RevenueCat → Integrations → Webhooks → Add new configuration:**

   | Поле | Значення |
   |---|---|
   | Webhook URL | `https://agfwiehbjcdpdykafkoa.supabase.co/functions/v1/revenuecat` |
   | Authorization header value | той самий рядок |
   | Environment | Production and Sandbox |
   | Events | All events |

9. Агентові написано «підписки налаштовано» (09.12.2026). Зроблено:
   - міграцію `20261218120000_subscription_offers.sql` застосовано на проєкті розробки, типи бази (`src/shared/api/types.gen.ts`) збігаються зі схемою;
   - вебхук перевірено справжньою тестовою покупкою, а не порожньою подією `TEST`: тижнева підписка в Test Store RevenueCat із симулятора; рядок у `subscriptions` з'явився за 2 с;
   - `ai_settings.require_subscription` на проєкті розробки ввімкнено. Без активної підписки сервер відповідає `subscription_required` (перевірено).

   Лишилось — покупки в пісочницях магазинів. Збірка розробки ходить лише в Test Store RevenueCat, тож для пісочниць потрібна збірка `preview` чи `production`: TestFlight на iPhone або внутрішнє тестування в Google Play (розділ 9). Входить у тестовий акаунт магазину людина, не агент:
   - **iPhone:** **Параметри → App Store → Sandbox Account** — увійти тестовим акаунтом із App Store Connect (**Users and Access → Sandbox → Test Accounts**).
   - **Android:** адреса тестувальника в **Play Console → Settings → License testing**.

   Що перевірити, коли збірка стоїть:
   - **Вступна ціна:** новий тестовий акаунт бачить на тижневій картці ~~$2.99~~ $0.99; після покупки, на тому ж акаунті, — уже без знижки.
   - **Знижка повернення** з'явиться не раніше ніж за 30 днів після кінця тестової підписки. Правило `canWinBack` рахує справжні дні, а пісочниця прискорює лише продовження, не календар. Тож цю перевірку ставте в календар: підписку скасувати, дочекатися кінця, через 30 днів відкрити пейвол тим самим акаунтом.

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
4. **Android:** **Firebase → Project settings → Service accounts → Generate new private key** — завантажиться файл JSON. Далі `npx eas-cli credentials -p android` → **production** → **Google Service Account** → **Manage your Google Service Account Key for Push Notifications (FCM V1)** → **Set up a Google Service Account Key for Push Notifications (FCM V1)** → шлях до файла. **Select an existing** — лише якщо цей самий JSON уже завантажений в EAS для цього проєкту Firebase. Файл не кладіть у теку проєкту.
5. Напишіть агенту «push налаштовано» — він перевірить доставку на тестовій збірці.

## 6. Іконка сповіщень Android

Android малює маленьку іконку сповіщення лише силуетом, тож зараз сповіщення таймерів показують стандартну іконку.

1. Потрібен файл PNG 96 × 96: білий знак на прозорому тлі, без напівпрозорих тіней і кольору. Знак — спрощений силует з іконки застосунку.
2. Покладіть його в `assets/images/notification-icon.png` і напишіть агенту «іконка сповіщень готова». Він пропише її в `expo-notifications` і в notifee та перевірить на емуляторі.

## 7. Листи про нові скарги — не на перший реліз

На перший реліз листи команді про нові скарги не налаштовуємо (рішення від 09.12.2026). Скарги на рецепти записуються в таблицю `reports`. Відкриті видно в Supabase → Table Editor → `moderation_queue`. Розглядають їх у SQL Editor: `select resolve_reports('hide', 'recipe', '<id рецепта>')` ховає рецепт і закриває скарги на нього, `'dismiss'` закриває скарги без змін. Перед поданням у магазини домовтеся, хто й коли туди заглядає: Apple чекає, що команда реагує на скарги. Функція `report-notify` розгорнута і без секретів нічого не надсилає. Коли листи знадобляться, агент поверне сюди кроки (ПЛ12).

## 8. Перевірка справжності застосунку: Firebase App Check

Безкоштовно. Застосунок уже надсилає токен App Check з кожним AI-запитом, функція `ai` вміє його перевіряти. Поки секрету `FIREBASE_PROJECT_NUMBER` немає, перевірка вимкнена.

1. **Firebase → App Check → Apps → Android-застосунок → Play Integrity → Register:** вписати SHA-256 ключа підпису. Їх два: ключ EAS (`npx eas-cli credentials -p android`) і ключ Google Play (**Цілісність додатка → Перейти в «Захищено за допомогою Google Play» → Захист Google Play → Керуйте підписуванням додатків у Google Play**) — додайте обидва.

   Перед реєстрацією прив’яжіть хмарний проєкт. **Цілісність додатка → Перейти в розділ «Захищено за допомогою Google Play».** На картці **Play Integrity API** (назва лишається англійською) кнопка **Почати**. Далі **Зв’язати проєкт Cloud** і оберіть `recipesbook-62e28`. Інших проєктів не чіпати. Термін життя токена на цьому екрані не питають.

   Термін життя питає вже Firebase, у вікні **Register** для Play Integrity, поле **Token time to live**. Лишіть типове **1 hour**. Коротше за годину не ставте: застосунок і так оновлює токен посеред строку, а надто короткий швидше вичерпує денну квоту Play Integrity. Довше за годину теж не треба. Дозволені межі Firebase — від 30 хвилин до 7 днів.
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

   Команда дасть посилання й QR-код: відкрийте їх на iPhone й установіть профіль. Після цього потрібна нова збірка iOS. Інший шлях — одразу TestFlight ([store-submission.md](store-submission.md), розділ 6).
7. **Ручна перевірка на справжніх пристроях** (П5), на iPhone й Android:
   - запустити таймер на 2 хв, заблокувати екран — сповіщення «час вийшов» приходить вчасно, зі звуком;
   - кнопки «Готово» і «+1 хв» у сповіщенні працюють, коли застосунок згорнуто й коли його змахнули зі списку;
   - Android: постійне сповіщення з відліком висить, доки триває готування, і зникає після завершення;
   - будильник у застосунку грає в беззвучному режимі й замовкає після підтвердження;
   - звуки шести процесів — послухати й погодити (П3).
8. **Оновлення без магазину (EAS Update).** Збірка зі старих налаштувань (до 09.12.2026) оновлень не отримує: потрібна нова збірка кожного профілю. Далі зміну лише в JavaScript, текстах чи картинках можна викласти без магазину:

   ```bash
   npm run update:preview -- --message "Що змінилось"
   ```

   ```bash
   npm run update:production -- --message "Що змінилось"
   ```

   Перша команда — на збірки `preview` і `store-test` (TestFlight, внутрішнє тестування Google Play), друга — на збірки з магазинів. Застосунок завантажує оновлення у фоні й запускає з наступного холодного старту; на відкритий застосунок і готування воно не впливає.

   Що треба знати:
   - Оновлення доходить лише до збірок з тим самим нативним кодом. Новий пакет з нативною частиною, зміна плагіна, `app.config.ts` поза `extra`, іконки чи заставки — це нова збірка в магазин, оновлення таку зміну не доставить.
   - Змінні беруться із середовища EAS (`--environment`), а не з `.env.local`. У середовищі **production** мають бути всі змінні з кроку 2, інакше Expo підставить значення з `.env.local`, тобто з проєкту розробки.
   - Невдале оновлення відкочується командою `npx eas-cli update:republish` з попереднім оновленням або в https://expo.dev → **Updates**.
   - Apple дозволяє так виправляти помилки й оновлювати вміст; нову функцію, яку не бачили рецензенти, краще подавати збіркою.

## 10. Бойове середовище

1. **Новий проєкт Supabase для продакшну** — тариф Pro, $25 на місяць, тому створюєте ви або явно дозволяєте агенту. https://supabase.com/dashboard → **New project:** назва `CookingApp prod`, регіон — Європа (Frankfurt), пароль бази згенерувати й зберегти в менеджері паролів.
2. Напишіть агенту «бойовий проєкт створено» — він застосує міграції, розгорне шість функцій і завантажить базу рецептів.
3. Повторіть у новому проєкті:
   - **Authentication → Sign In / Providers → Allow anonymous sign-ins** — увімкнути;
   - розділ 3, кроки 2 і 5 (провайдери Apple і Google);
   - секрети функцій: `GEMINI_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`, `PUSH_WEBHOOK_SECRET`, `PUSH_MODE`, `FIREBASE_PROJECT_NUMBER`, за потреби `APP_CHECK_MODE`. Випадкові рядки згенеруйте нові, не ті, що на проєкті розробки;
   - вебхук бази даних для push (розділ 5, крок 2);
   - у RevenueCat — вебхук на адресу нового проєкту: `https://<ref бойового проєкту>.supabase.co/functions/v1/revenuecat` (розділ 4, крок 8);
   - **Database → Backups → Point in Time Recovery** — увімкнути, якщо бюджет дозволяє (від $100 на місяць додатково). Без нього є щоденні копії за 7 днів.
4. **Google AI Studio → API keys → Create API key:** окремий ключ для продакшну на платному тарифі, зі своїм бюджетом (розділ 1). Він і йде в секрет `GEMINI_API_KEY` бойового проєкту.
5. У EAS для середовища **production** замініть `SUPABASE_URL` і `SUPABASE_PUBLISHABLE_KEY` на значення бойового проєкту (**Project Settings → API Keys**).
6. **Перейменувати проєкт розробки** (ПЛ4): **Project Settings → General → Project name** → `CookingApp dev`. Зараз у назві ваша пошта.

## 11. Магазини

Винесено в окремий документ: [store-submission.md](store-submission.md). Там по порядку: що збирає застосунок (основа для анкет), назва й юридичні сторінки, App Store Connect (запис, App Information, вікова категорія, App Privacy, ціни, сторінка версії, примітки для рецензента), Google Play Console (запис, сторінка магазину, усі розділи App content з відповідями, Data safety), тексти сторінок і закрите тестування.

Перед анкетами треба вирішити одне питання: блокувати чи лишити рекламний ідентифікатор Android, який додає Firebase Analytics ([store-submission.md](store-submission.md), розділ 1).

## 12. Перед поданням

1. **Аналітика.** Напишіть агенту «перевір події»: він пройде застосунок на тестовій збірці й звірить у **Firebase → Analytics → DebugView**, що кожна подія з каталогу прийшла з правильними властивостями.
2. **Тексти.** Вичитати аркуш [texts-review.md](texts-review.md) і дати його носіям en, de і pt-BR; підтвердити припущення в групах «Тексти» й «Поведінка» в [owner-questions.md](owner-questions.md).
3. **Рецепти.** Перевірити очима або приготувати 21 рецепт з аркуша `scripts/recipe-base/owner-review.md` і переглянути еталонні рецепти та їхні переклади (П4).
4. **Подання:** в App Store Connect — **Add for Review**; у Play Console — **Production → Create new release** з поетапним випуском (почати з 10–20 %).
