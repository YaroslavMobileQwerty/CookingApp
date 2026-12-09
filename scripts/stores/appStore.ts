// App Store Connect (docs/store-submission.md, section 3): what the public API can set. Attribute
// names follow Apple's API reference (AgeRatingDeclarationUpdateRequest, AppInfoUpdateRequest,
// AppStoreVersionLocalizationCreateRequest, AppStoreReviewDetailCreateRequest).

import { sign } from 'node:crypto';

import {
  AGE_RATING,
  APP_ATTRIBUTES,
  BUNDLE_ID,
  CATEGORIES,
  LOCALES,
  RELEASE_TYPE,
  REVIEW_NOTES,
} from './answers';
import { type ApiClient, type Doc, type Log, compact, base64url, jwtInput } from './api';
import type { Listing } from './listing';

export const APP_STORE_API = 'https://api.appstoreconnect.apple.com';

export type AppStoreKey = { keyId: string; issuerId: string; privateKey: string };

// ES256 token for the App Store Connect API; Apple accepts at most 20 minutes of life.
export const appStoreToken = (key: AppStoreKey, now = Date.now()): string => {
  const iat = Math.floor(now / 1000);
  const input = jwtInput(
    { alg: 'ES256', kid: key.keyId, typ: 'JWT' },
    { iss: key.issuerId, iat, exp: iat + 15 * 60, aud: 'appstoreconnect-v1' },
  );
  const signature = sign('sha256', Buffer.from(input), {
    key: key.privateKey,
    dsaEncoding: 'ieee-p1363',
  });
  return `${input}.${base64url(signature)}`;
};

export type StoreLinks = {
  privacyUrl?: string;
  termsUrl?: string;
  supportUrl?: string;
  supportEmail?: string;
  website?: string;
  copyright?: string;
};

export type ReviewContact = {
  contactFirstName?: string;
  contactLastName?: string;
  contactPhone?: string;
  contactEmail?: string;
};

type Resource = { id: string; type: string; attributes?: Record<string, unknown> };

const resources = (doc: Doc | null): Resource[] => {
  const data = doc?.data as Resource | Resource[] | null | undefined;
  if (!data) return [];
  return Array.isArray(data) ? data : [data];
};

// States in which Apple still lets the record be edited.
const EDITABLE_INFO = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED'];
const EDITABLE_VERSION = [
  'PREPARE_FOR_SUBMISSION',
  'DEVELOPER_REJECTED',
  'REJECTED',
  'METADATA_REJECTED',
];

export async function fillAppStore({
  client,
  listing,
  links,
  reviewContact,
  log,
}: {
  client: ApiClient;
  listing: Listing;
  links: StoreLinks;
  reviewContact: ReviewContact;
  log: Log;
}): Promise<void> {
  const [app] = resources(await client.send('GET', `/v1/apps?filter[bundleId]=${BUNDLE_ID}`));
  if (!app)
    throw new Error(
      `В App Store Connect немає застосунку ${BUNDLE_ID}. Створіть запис (розділ 3.1) і запустіть знову.`,
    );

  log('3.2 · App Information');
  await client.change('Content Rights', 'PATCH', `/v1/apps/${app.id}`, {
    data: { type: 'apps', id: app.id, attributes: APP_ATTRIBUTES },
  });

  const info = resources(await client.send('GET', `/v1/apps/${app.id}/appInfos`)).find(item =>
    EDITABLE_INFO.includes(String(item.attributes?.state)),
  );
  if (!info)
    throw new Error(
      'App Information зараз не можна змінювати: версія на перевірці або вже вийшла.',
    );

  await client.change('Категорії: Food & Drink, Lifestyle', 'PATCH', `/v1/appInfos/${info.id}`, {
    data: {
      type: 'appInfos',
      id: info.id,
      relationships: {
        primaryCategory: { data: { type: 'appCategories', id: CATEGORIES.primary } },
        secondaryCategory: { data: { type: 'appCategories', id: CATEGORIES.secondary } },
      },
    },
  });

  const infoLocalizations = resources(
    await client.send('GET', `/v1/appInfos/${info.id}/appInfoLocalizations`),
  );
  for (const locale of LOCALES) {
    const texts = listing[locale] ?? {};
    const attributes = compact({
      name: texts.name,
      subtitle: texts.subtitle,
      privacyPolicyUrl: links.privacyUrl,
    });
    const existing = infoLocalizations.find(item => item.attributes?.locale === locale);
    if (existing && Object.keys(attributes).length > 0)
      await client.change(
        `${locale}: назва, підзаголовок, Privacy Policy URL`,
        'PATCH',
        `/v1/appInfoLocalizations/${existing.id}`,
        { data: { type: 'appInfoLocalizations', id: existing.id, attributes } },
      );
    else if (!existing && texts.name)
      await client.change(`${locale}: нова мова сторінки`, 'POST', '/v1/appInfoLocalizations', {
        data: {
          type: 'appInfoLocalizations',
          attributes: { locale, ...attributes },
          relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } },
        },
      });
    else if (!existing)
      log(`  – ${locale}: мови ще немає, а без назви в listing.json її не додати`);
  }

  log('3.3 · Age Rating');
  const [rating] = resources(
    await client.send('GET', `/v1/appInfos/${info.id}/ageRatingDeclaration`),
  );
  if (rating)
    await client.change(
      'Анкета віку (очікувано 13+)',
      'PATCH',
      `/v1/ageRatingDeclarations/${rating.id}`,
      { data: { type: 'ageRatingDeclarations', id: rating.id, attributes: AGE_RATING } },
    );
  else log('  – Анкети віку не знайдено');

  log('3.7 · Сторінка версії');
  const [version] = resources(
    await client.send(
      'GET',
      `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&filter[appVersionState]=${EDITABLE_VERSION.join(',')}`,
    ),
  );
  if (!version)
    throw new Error(
      'Немає версії iOS, яку можна змінювати (очікувалась 1.0 Prepare for Submission).',
    );

  await client.change('Ручний випуск і Copyright', 'PATCH', `/v1/appStoreVersions/${version.id}`, {
    data: {
      type: 'appStoreVersions',
      id: version.id,
      attributes: compact({ releaseType: RELEASE_TYPE, copyright: links.copyright }),
    },
  });

  const versionLocalizations = resources(
    await client.send('GET', `/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`),
  );
  for (const locale of LOCALES) {
    const texts = listing[locale] ?? {};
    const attributes = compact({
      description: texts.description,
      keywords: texts.keywords,
      promotionalText: texts.promotionalText,
      supportUrl: links.supportUrl,
    });
    const existing = versionLocalizations.find(item => item.attributes?.locale === locale);
    if (existing && Object.keys(attributes).length > 0)
      await client.change(
        `${locale}: опис, ключові слова, рекламний текст, Support URL`,
        'PATCH',
        `/v1/appStoreVersionLocalizations/${existing.id}`,
        { data: { type: 'appStoreVersionLocalizations', id: existing.id, attributes } },
      );
    else if (!existing && texts.description)
      await client.change(`${locale}: тексти версії`, 'POST', '/v1/appStoreVersionLocalizations', {
        data: {
          type: 'appStoreVersionLocalizations',
          attributes: { locale, ...attributes },
          relationships: {
            appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } },
          },
        },
      });
  }

  log('3.7 · App Review Information');
  const [review] = resources(
    await client.send('GET', `/v1/appStoreVersions/${version.id}/appStoreReviewDetail`),
  );
  const reviewAttributes = {
    ...compact(reviewContact),
    demoAccountRequired: false,
    notes: REVIEW_NOTES,
  };
  if (review)
    await client.change(
      'Контакти, вхід не потрібен, Notes',
      'PATCH',
      `/v1/appStoreReviewDetails/${review.id}`,
      { data: { type: 'appStoreReviewDetails', id: review.id, attributes: reviewAttributes } },
    );
  else
    await client.change('Контакти, вхід не потрібен, Notes', 'POST', '/v1/appStoreReviewDetails', {
      data: {
        type: 'appStoreReviewDetails',
        attributes: reviewAttributes,
        relationships: {
          appStoreVersion: { data: { type: 'appStoreVersions', id: version.id } },
        },
      },
    });
}
