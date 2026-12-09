// Project rules that the linter enforces: layer boundaries, aliases instead of `../`, no literal
// copy in JSX, no raw colors, fonts, or sizes outside the theme. See .cursor/rules/architecture.mdc,
// styling.mdc, and theme-only.mdc.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

const SRC = 'src/**/*.{ts,tsx}';
const TESTS = ['**/__tests__/**', '**/*.test.{ts,tsx}'];
const TOKENS = 'src/shared/ui/styles/tokens.ts';
const ENVIRONMENT = 'src/shared/config/environment.ts';

// ---------- imports ----------

const relativeClimb = {
  regex: '^\\.\\./',
  message: 'Import through a `~/` alias. Only your own nested folders use `./`.',
};

const layer = (...names) => ({
  group: names.map(name => `~/${name}/*`),
  message: 'Imports flow app → screens → widgets → shared; every layer may import domain.',
});

const privatePalette = {
  group: ['~/shared/ui/styles/tokens'],
  message: 'The raw palette is private. Use semantic colors from the theme.',
};

const expoConstants = {
  group: ['expo-constants'],
  message: 'Read configuration through getConfig() from ~/shared/config/environment.',
};

const reactNativeStyleSheet = {
  name: 'react-native',
  importNames: ['StyleSheet'],
  message: "Import StyleSheet from 'react-native-unistyles'.",
};

// Server data goes through src/shared/api: the Supabase SDK and the query hooks live there, and
// screens call domain hooks such as useRecipe(id).
const supabaseSdk = {
  group: ['@supabase/*'],
  message: 'The Supabase SDK is used only in src/shared/api.',
};

const queryHooks = {
  name: '@tanstack/react-query',
  importNames: ['useQuery', 'useMutation', 'useInfiniteQuery', 'useSuspenseQuery', 'useQueries'],
  message: 'Call a domain hook from ~/shared/api/queries or ~/shared/api/mutations.',
};

const domainPurity = {
  group: [
    'react',
    'react-*',
    'react-native',
    'react-native-*',
    '@react-native/*',
    'expo',
    'expo-*',
    '@expo/*',
    'i18next',
  ],
  message: 'src/domain is pure TypeScript: no React, React Native, Expo, or i18n.',
};

const restrictedImports = ({
  layers = [],
  domain = false,
  palette = true,
  constants = true,
  serverData = true,
}) => [
  'error',
  {
    paths: [reactNativeStyleSheet, ...(serverData ? [queryHooks] : [])],
    patterns: [
      ...(serverData ? [supabaseSdk] : []),
      relativeClimb,
      ...(layers.length ? [layer(...layers)] : []),
      ...(domain ? [domainPurity] : []),
      ...(palette ? [privatePalette] : []),
      ...(constants ? [expoConstants] : []),
    ],
  },
];

// ---------- syntax ----------

const COPY_PROPS = 'accessibilityLabel|accessibilityHint|placeholder|title|label';

const jsxCopy = [
  {
    selector: 'JSXText[value=/\\S/]',
    message: 'User-facing text comes from i18n: t("area.component.key").',
  },
  {
    selector: 'JSXExpressionContainer > Literal[value=/\\S/]',
    message: 'User-facing text comes from i18n: t("area.component.key").',
  },
  {
    selector: `JSXAttribute[name.name=/^(${COPY_PROPS})$/] > Literal`,
    message: 'Labels, hints, and placeholders come from i18n.',
  },
  {
    selector: "JSXAttribute[name.name='style'] > JSXExpressionContainer > ObjectExpression",
    message: 'No inline style objects. Put the style in styles.ts.',
  },
];

const colors = [
  {
    selector: 'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
    message: 'No color literals. Use theme.colors.* (semantic tokens).',
  },
  {
    selector: 'Literal[value=/^(rgb|hsl)a?\\(/]',
    message: 'No color literals. Use theme.colors.* (semantic tokens).',
  },
];

const fonts = [
  {
    selector: "Property[key.name='fontFamily'] > Literal",
    message: 'No font family strings. Use StyledText or theme.fonts.*.',
  },
];

const processEnv = [
  {
    selector: "MemberExpression[object.name='process'][property.name='env']",
    message: 'Read configuration through getConfig() from ~/shared/config/environment.',
  },
];

const domainClock = [
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: 'src/domain never reads the clock. Take `now` as an argument.',
  },
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: 'src/domain never reads the clock. Take `now` as an argument.',
  },
];

const SIZE_KEYS =
  'margin.*|padding.*|gap|rowGap|columnGap|top|right|bottom|left|inset.*|width|height|' +
  'minWidth|minHeight|maxWidth|maxHeight|fontSize|lineHeight|letterSpacing|border.*Width|' +
  'border.*Radius';

const rawSizes = [
  {
    selector: `Property[key.name=/^(${SIZE_KEYS})$/] > Literal[value>1]`,
    message:
      'No raw sizes. Use theme.space / radius / borderWidth / metrics, or a named constant for a one-off.',
  },
];

const restrictedSyntax = (...groups) => ['error', ...groups.flat()];

const base = [jsxCopy, colors, fonts, processEnv];

module.exports = defineConfig([
  { ignores: ['node_modules/', '.expo/', 'dist/', 'coverage/', 'ios/', 'android/'] },
  expoConfig,
  {
    rules: {
      'react/jsx-no-useless-fragment': 'error',
      eqeqeq: ['error', 'always'],
    },
  },

  // ---------- src ----------
  {
    files: [SRC],
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-imports': restrictedImports({}),
      'no-restricted-syntax': restrictedSyntax(...base),
    },
  },
  {
    files: ['src/screens/**'],
    rules: { 'no-restricted-imports': restrictedImports({ layers: ['app', 'screens'] }) },
  },
  {
    files: ['src/widgets/**'],
    rules: { 'no-restricted-imports': restrictedImports({ layers: ['app', 'screens'] }) },
  },
  {
    files: ['src/shared/**'],
    rules: {
      'no-restricted-imports': restrictedImports({ layers: ['app', 'screens', 'widgets'] }),
    },
  },
  {
    files: ['src/shared/api/**'],
    rules: {
      'no-restricted-imports': restrictedImports({
        layers: ['app', 'screens', 'widgets'],
        serverData: false,
      }),
    },
  },
  {
    files: ['src/shared/ui/styles/**'],
    rules: {
      'no-restricted-imports': restrictedImports({
        layers: ['app', 'screens', 'widgets'],
        palette: false,
      }),
    },
  },
  {
    files: [ENVIRONMENT],
    rules: {
      'no-restricted-imports': restrictedImports({
        layers: ['app', 'screens', 'widgets'],
        constants: false,
      }),
      'no-restricted-syntax': restrictedSyntax(jsxCopy, colors, fonts),
    },
  },
  {
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': restrictedImports({
        layers: ['app', 'screens', 'widgets', 'shared'],
        domain: true,
      }),
      'no-restricted-syntax': restrictedSyntax(...base, domainClock),
    },
  },
  {
    files: ['src/**/styles.ts'],
    rules: { 'no-restricted-syntax': restrictedSyntax(...base, rawSizes) },
  },
  {
    files: [TOKENS],
    rules: { 'no-restricted-syntax': restrictedSyntax(jsxCopy, processEnv) },
  },
  {
    // Tests render their own subject through its alias and may mock any SDK.
    files: TESTS,
    rules: {
      'no-restricted-imports': restrictedImports({
        palette: false,
        constants: false,
        serverData: false,
      }),
      'no-restricted-syntax': 'off',
    },
  },

  // ---------- supabase edge functions ----------
  {
    // Deno resolves a function's own files only by relative path; `~/` reaches shared domain code.
    files: ['supabase/functions/**'],
    rules: { 'no-restricted-imports': 'off' },
  },

  // ---------- recipe-base pipeline ----------
  {
    // A service script outside `src`: its own files by relative path (Node resolves no alias for
    // them), the AI module from supabase/functions, `~/` for domain code.
    files: ['scripts/recipe-base/**'],
    rules: { 'no-restricted-imports': 'off' },
  },

  // ---------- store records script ----------
  {
    // A service script outside `src`, like the pipeline above: its own files by relative path.
    files: ['scripts/stores/**'],
    rules: { 'no-restricted-imports': 'off' },
  },

  prettierConfig,
]);
