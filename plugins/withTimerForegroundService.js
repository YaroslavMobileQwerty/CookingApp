const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

// F9 · the Android ongoing timer notification runs as a notifee foreground service (owner
// decision 07.12.2026, П20). notifee declares its service as `shortService`, which Android 14
// stops after about three minutes; cooking timers run longer, so the service is redeclared as
// `specialUse` with the reason Google Play asks for.
//
// Exact alarms (owner decision 07.12.2026, ПЛ13): without them Android delivers the «time is up»
// notification late (about 30 s on an idle emulator, minutes in deep sleep), and expo-notifications
// falls back to an inexact alarm. Timers are the core of the app, so it declares USE_EXACT_ALARM,
// granted at install on Android 13+ (Google Play asks for a declaration). Android 12 has no such
// permission; there SCHEDULE_EXACT_ALARM is granted at install, so it stays, capped at API 32:
// on 14+ it is off by default and would only send people to the settings. notifee declares it
// without a cap, so that entry is replaced.

const SERVICE = 'app.notifee.core.ForegroundService';
const SPECIAL_USE = 'android.permission.FOREGROUND_SERVICE_SPECIAL_USE';
const SCHEDULE_EXACT_ALARM = 'android.permission.SCHEDULE_EXACT_ALARM';
const USE_EXACT_ALARM = 'android.permission.USE_EXACT_ALARM';
// The last API level without USE_EXACT_ALARM (Android 12L).
const LAST_API_WITHOUT_USE_EXACT_ALARM = '32';

const withTimerForegroundService = (config, { subtype }) => {
  const withPermission = AndroidConfig.Permissions.withPermissions(config, [
    'android.permission.FOREGROUND_SERVICE',
    SPECIAL_USE,
    USE_EXACT_ALARM,
  ]);
  return withAndroidManifest(withPermission, result => {
    const { manifest } = result.modResults;
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] ?? 'http://schemas.android.com/tools';
    manifest['uses-permission'] = [
      ...(manifest['uses-permission'] ?? []).filter(
        item => item.$['android:name'] !== SCHEDULE_EXACT_ALARM,
      ),
      {
        $: {
          'android:name': SCHEDULE_EXACT_ALARM,
          'android:maxSdkVersion': LAST_API_WITHOUT_USE_EXACT_ALARM,
          'tools:node': 'replace',
        },
      },
    ];
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(result.modResults);
    application.service = [
      ...(application.service ?? []).filter(item => item.$['android:name'] !== SERVICE),
      {
        $: {
          'android:name': SERVICE,
          'android:exported': 'false',
          'android:foregroundServiceType': 'specialUse',
          'tools:replace': 'android:foregroundServiceType',
        },
        property: [
          {
            $: {
              'android:name': 'android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE',
              'android:value': subtype,
            },
          },
        ],
      },
    ];
    return result;
  });
};

module.exports = withTimerForegroundService;
