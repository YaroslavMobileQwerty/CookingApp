// Store-page texts (docs/store-submission.md, section 5). They live in scripts/stores/listing.json
// once written and reviewed; until then the script leaves the texts in the stores as they are.

import { LOCALES, type Locale } from './answers';

export type ListingTexts = {
  // Both stores.
  name?: string;
  // App Store.
  subtitle?: string;
  description?: string;
  keywords?: string;
  promotionalText?: string;
  // Google Play.
  shortDescription?: string;
  fullDescription?: string;
};

export type Listing = Partial<Record<Locale, ListingTexts>>;

export const LIMITS: Record<keyof ListingTexts, number> = {
  name: 30,
  subtitle: 30,
  description: 4000,
  keywords: 100,
  promotionalText: 170,
  shortDescription: 80,
  fullDescription: 4000,
};

// Problems that would make a store refuse the texts, in Ukrainian for the person running the script.
export const listingProblems = (listing: Listing): string[] => {
  const problems: string[] = [];
  for (const [locale, texts] of Object.entries(listing)) {
    if (!(LOCALES as readonly string[]).includes(locale)) {
      problems.push(`${locale}: мови немає серед ${LOCALES.join(', ')}`);
      continue;
    }
    for (const [field, value] of Object.entries(texts ?? {})) {
      const limit = LIMITS[field as keyof ListingTexts];
      if (limit === undefined) problems.push(`${locale}.${field}: невідоме поле`);
      else if (typeof value !== 'string') problems.push(`${locale}.${field}: має бути рядком`);
      else if ([...value].length > limit)
        problems.push(`${locale}.${field}: ${[...value].length} символів, ліміт ${limit}`);
    }
    if (texts?.keywords?.includes(', '))
      problems.push(`${locale}.keywords: ключові слова — через кому без пробілів`);
  }
  return problems;
};

// Apple rejects a subscription app whose description lacks the terms and privacy links (3.1.2).
export const appStoreListingProblems = (
  listing: Listing,
  links: { termsUrl?: string; privacyUrl?: string },
): string[] =>
  Object.entries(listing).flatMap(([locale, texts]) => {
    const description = texts?.description;
    if (!description) return [];
    return (
      [
        ['STORE_TERMS_URL', links.termsUrl],
        ['privacyUrl в answers.ts', links.privacyUrl],
      ] as const
    ).flatMap(([name, url]) => {
      if (!url) return [`${locale}.description: задайте ${name}, щоб перевірити посилання в описі`];
      if (!description.includes(url)) return [`${locale}.description: немає посилання ${url}`];
      return [];
    });
  });
