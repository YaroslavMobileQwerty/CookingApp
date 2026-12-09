// The runtime version of EAS Update is a fingerprint of the native side (app.config.ts,
// `runtimeVersion`). `extra` holds the environment's values (APP_ENV, Supabase, RevenueCat and
// Google client ids). They are read in JavaScript only, so they are left out of the fingerprint:
// otherwise any difference between the variables of a build and of an update would cut the update
// off from the builds it is meant for.
const { DEFAULT_SOURCE_SKIPS, SourceSkips } = require('expo/fingerprint');

/** @type {import('expo/fingerprint').Config} */
module.exports = {
  sourceSkips: DEFAULT_SOURCE_SKIPS | SourceSkips.ExpoConfigExtraSection,
};
