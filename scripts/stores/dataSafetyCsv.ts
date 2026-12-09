// The Data safety CSV that Google Play takes in Console («Import from CSV») and through the API
// (applications.dataSafety). Question and response ids follow Google's sample file linked from
// support.google.com/googleplay/android-developer/answer/10787469; every data type gets its rows,
// collected or not, as in the sample.

import { type CollectedType, DATA_SAFETY } from './answers';

const DATA_TYPES: Record<string, string[]> = {
  PSL_DATA_TYPES_PERSONAL: [
    'PSL_NAME',
    'PSL_EMAIL',
    'PSL_USER_ACCOUNT',
    'PSL_ADDRESS',
    'PSL_PHONE',
    'PSL_RACE_ETHNICITY',
    'PSL_POLITICAL_RELIGIOUS',
    'PSL_SEXUAL_ORIENTATION_GENDER_IDENTITY',
    'PSL_OTHER_PERSONAL',
  ],
  PSL_DATA_TYPES_FINANCIAL: [
    'PSL_PURCHASE_HISTORY',
    'PSL_CREDIT_SCORE',
    'PSL_CREDIT_DEBIT_BANK_ACCOUNT_NUMBER',
    'PSL_OTHER',
  ],
  PSL_DATA_TYPES_LOCATION: ['PSL_APPROX_LOCATION', 'PSL_PRECISE_LOCATION'],
  PSL_DATA_TYPES_SEARCH_AND_BROWSING: ['PSL_WEB_BROWSING_HISTORY'],
  PSL_DATA_TYPES_EMAIL_AND_TEXT: ['PSL_EMAILS', 'PSL_SMS_CALL_LOG', 'PSL_OTHER_MESSAGES'],
  PSL_DATA_TYPES_PHOTOS_AND_VIDEOS: ['PSL_PHOTOS', 'PSL_VIDEOS'],
  PSL_DATA_TYPES_AUDIO: ['PSL_AUDIO', 'PSL_MUSIC', 'PSL_OTHER_AUDIO'],
  PSL_DATA_TYPES_HEALTH_AND_FITNESS: ['PSL_HEALTH', 'PSL_FITNESS'],
  PSL_DATA_TYPES_CONTACTS: ['PSL_CONTACTS'],
  PSL_DATA_TYPES_CALENDAR: ['PSL_CALENDAR'],
  PSL_DATA_TYPES_APP_PERFORMANCE: [
    'PSL_CRASH_LOGS',
    'PSL_PERFORMANCE_DIAGNOSTICS',
    'PSL_OTHER_PERFORMANCE',
  ],
  PSL_DATA_TYPES_FILES_AND_DOCS: ['PSL_FILES_AND_DOCS'],
  PSL_DATA_TYPES_APP_ACTIVITY: [
    'PSL_USER_INTERACTION',
    'PSL_IN_APP_SEARCH_HISTORY',
    'PSL_APPS_ON_DEVICE',
    'PSL_USER_GENERATED_CONTENT',
    'PSL_OTHER_APP_ACTIVITY',
  ],
  PSL_DATA_TYPES_IDENTIFIERS: ['PSL_DEVICE_ID'],
};

const PURPOSES = [
  'APP_FUNCTIONALITY',
  'ANALYTICS',
  'DEVELOPER_COMMUNICATIONS',
  'FRAUD_PREVENTION_SECURITY',
  'ADVERTISING',
  'PERSONALIZATION',
  'ACCOUNT_MANAGEMENT',
] as const;

const HEADER =
  'Question ID (machine readable),Response ID (machine readable),Response value,Answer requirement,Human-friendly question label';

type Row = [question: string, response: string, value: '' | 'TRUE' | 'FALSE', requirement: string];

const flag = (on: boolean): '' | 'TRUE' => (on ? 'TRUE' : '');

const usageRows = (type: string, answer: CollectedType | undefined): Row[] => {
  const q = (name: string) => `PSL_DATA_USAGE_RESPONSES:${type}:${name}`;
  const purposes = new Set<string>(answer?.purposes ?? []);
  return [
    [
      q('PSL_DATA_USAGE_COLLECTION_AND_SHARING'),
      'PSL_DATA_USAGE_ONLY_COLLECTED',
      flag(!!answer),
      'MULTIPLE_CHOICE',
    ],
    [
      q('PSL_DATA_USAGE_COLLECTION_AND_SHARING'),
      'PSL_DATA_USAGE_ONLY_SHARED',
      '',
      'MULTIPLE_CHOICE',
    ],
    [q('PSL_DATA_USAGE_EPHEMERAL'), '', answer ? 'FALSE' : '', 'MAYBE_REQUIRED'],
    [
      q('DATA_USAGE_USER_CONTROL'),
      'PSL_DATA_USAGE_USER_CONTROL_OPTIONAL',
      flag(!!answer?.optional),
      'SINGLE_CHOICE',
    ],
    [
      q('DATA_USAGE_USER_CONTROL'),
      'PSL_DATA_USAGE_USER_CONTROL_REQUIRED',
      flag(!!answer && !answer.optional),
      'SINGLE_CHOICE',
    ],
    ...PURPOSES.map((purpose): Row => [
      q('DATA_USAGE_COLLECTION_PURPOSE'),
      `PSL_${purpose}`,
      flag(purposes.has(purpose)),
      'MULTIPLE_CHOICE',
    ]),
    ...PURPOSES.map((purpose): Row => [
      q('DATA_USAGE_SHARING_PURPOSE'),
      `PSL_${purpose}`,
      '',
      'MULTIPLE_CHOICE',
    ]),
  ];
};

export const dataSafetyRows = (answers = DATA_SAFETY): Row[] => {
  const collected: Record<string, CollectedType> = answers.collected;
  const types = Object.values(DATA_TYPES).flat();
  const unknown = Object.keys(collected).filter(type => !types.includes(type));
  if (unknown.length > 0) throw new Error(`Unknown Data safety types: ${unknown.join(', ')}`);

  const any = Object.keys(collected).length > 0;
  return [
    ['PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA', '', any ? 'TRUE' : 'FALSE', 'REQUIRED'],
    [
      'PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT',
      '',
      answers.encryptedInTransit ? 'TRUE' : 'FALSE',
      'MAYBE_REQUIRED',
    ],
    [
      'PSL_DATA_COLLECTION_USER_REQUEST_DELETE',
      '',
      answers.userCanRequestDeletion ? 'TRUE' : 'FALSE',
      'MAYBE_REQUIRED',
    ],
    ...Object.entries(DATA_TYPES).flatMap(([group, members]) =>
      members.map((type): Row => [group, type, flag(type in collected), 'MULTIPLE_CHOICE']),
    ),
    ...types.flatMap(type => usageRows(type, collected[type])),
  ];
};

// The label column is for people reading the file; Google reads the ids.
export const dataSafetyCsv = (answers = DATA_SAFETY): string =>
  [HEADER, ...dataSafetyRows(answers).map(row => [...row, ''].join(','))].join('\n') + '\n';
