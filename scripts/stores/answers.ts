// The store answers from docs/store-submission.md, in the shape the store APIs take. When the
// document changes, change this file with it: the two must say the same thing.

export const BUNDLE_ID = 'com.yarapps.cookingapp';

// Store-page languages (docs/store-submission.md, 3.1 and 4.1): English first, as the fallback for
// countries without a translation.
export const LOCALES = ['en-US', 'uk', 'de-DE', 'pt-BR'] as const;
export type Locale = (typeof LOCALES)[number];

// 3.2 · App Information. The primary language (English, U.S.) is chosen when the record is
// created (3.1), so the script leaves it alone.
export const APP_ATTRIBUTES = {
  // Base recipes and photos are CC BY-SA and compatible licences, credited in the app.
  contentRightsDeclaration: 'USES_THIRD_PARTY_CONTENT',
} as const;

// The owner's public pages (store-submission section 2), given by the owner on 09.12.2026.
export const STORE_PAGES = {
  privacyUrl: 'https://yaroslavmobileqwerty.github.io/sleepTherapySite/privacy-policy.html',
  supportUrl: 'https://yaroslavmobileqwerty.github.io/sleepTherapySite/index.html#contact',
} as const;

export const CATEGORIES = { primary: 'FOOD_AND_DRINK', secondary: 'LIFESTYLE' } as const;

// 3.3 · Age Rating; expected result 13+. Frequency answers use the iOS 26 scale (INFREQUENT,
// FREQUENT); the attribute names are App Store Connect's AgeRatingDeclaration.
export const AGE_RATING = {
  parentalControls: false,
  ageAssurance: false,
  unrestrictedWebAccess: false,
  userGeneratedContent: true,
  socialMedia: true,
  socialMediaAgeRestricted: false,
  messagingAndChat: false,
  sharedLocation: false,
  advertising: false,
  profanityOrCrudeHumor: 'NONE',
  horrorOrFearThemes: 'NONE',
  alcoholTobaccoOrDrugUseOrReferences: 'INFREQUENT',
  datingAndRelationships: false,
  medicalOrTreatmentInformation: 'NONE',
  healthOrWellnessTopics: false,
  matureOrSuggestiveThemes: 'NONE',
  sexualContentOrNudity: 'NONE',
  sexualContentGraphicAndNudity: 'NONE',
  violenceCartoonOrFantasy: 'NONE',
  violenceRealistic: 'NONE',
  violenceRealisticProlongedGraphicOrSadistic: 'NONE',
  gunsOrOtherWeapons: 'NONE',
  gambling: false,
  lootBox: false,
  gamblingSimulated: 'NONE',
  contests: 'NONE',
  ageRatingOverrideV2: 'NONE',
} as const;

// 3.7 · App Review Information, Notes.
export const REVIEW_NOTES = [
  'No account is needed: the app signs in anonymously on first launch. Sign in with Apple and Google are optional and only link the anonymous account.',
  'Subscriptions (CookMore Pro, weekly and yearly) unlock AI features, unlimited cooking sessions, an unlimited recipe book and multi-recipe shopping lists. The paywall opens after onboarding or from Settings → Subscription.',
  'User-generated content (public recipes, comments, photos) is moderated: public recipes pass an automatic review before anyone else sees them, every item can be reported, users can be blocked, and reports go to a human review queue.',
  'Account deletion: Settings → Account → Delete account.',
].join('\n');

export const RELEASE_TYPE = 'MANUAL';

// 4.4 · Data safety. Shared is «no» for every type: only our processors see the data.
export type Purpose = 'APP_FUNCTIONALITY' | 'ANALYTICS' | 'ACCOUNT_MANAGEMENT';
export type CollectedType = { optional: boolean; purposes: Purpose[] };

export const DATA_SAFETY = {
  encryptedInTransit: true,
  userCanRequestDeletion: true,
  collected: {
    PSL_EMAIL: { optional: true, purposes: ['ACCOUNT_MANAGEMENT'] },
    PSL_NAME: { optional: true, purposes: ['APP_FUNCTIONALITY'] },
    PSL_USER_ACCOUNT: { optional: false, purposes: ['APP_FUNCTIONALITY', 'ACCOUNT_MANAGEMENT'] },
    PSL_PURCHASE_HISTORY: { optional: true, purposes: ['APP_FUNCTIONALITY'] },
    PSL_PHOTOS: { optional: true, purposes: ['APP_FUNCTIONALITY'] },
    PSL_USER_INTERACTION: { optional: false, purposes: ['ANALYTICS'] },
    PSL_USER_GENERATED_CONTENT: { optional: true, purposes: ['APP_FUNCTIONALITY'] },
    PSL_CRASH_LOGS: { optional: false, purposes: ['APP_FUNCTIONALITY'] },
    PSL_PERFORMANCE_DIAGNOSTICS: { optional: false, purposes: ['APP_FUNCTIONALITY'] },
    PSL_DEVICE_ID: { optional: false, purposes: ['APP_FUNCTIONALITY', 'ANALYTICS'] },
  } satisfies Record<string, CollectedType>,
};

// What the APIs cannot set: the script prints this list at the end of every run.
export const MANUAL_STEPS = {
  apple: [
    '3.1 — створити запис застосунку (API не створює застосунки)',
    '3.4 — App Privacy (у публічному API цього розділу немає)',
    '3.5 — доступність у країнах, Mac і Vision Pro',
    '3.7 — знімки екрана, збірка, підписки до першої версії',
  ],
  google: [
    '4.1 — створити застосунок',
    '4.2 — категорія й теги',
    '4.3 — іконка, банер, знімки екрана',
    '4.4 — Privacy policy, Ads, App access, Content rating, Target audience, News, Government, Financial, Health, Advertising ID, Foreground service, Exact alarm',
    '4.4 — у Data safety: способи створення акаунта й посилання на видалення акаунта (їх немає в CSV)',
    '4.5 — країни',
  ],
};
