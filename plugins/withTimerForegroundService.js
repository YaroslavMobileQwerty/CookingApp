const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

// F9 · the Android ongoing timer notification runs as a notifee foreground service (owner
// decision 07.12.2026, П20). notifee declares its service as `shortService`, which Android 14
// stops after about three minutes; cooking timers run longer, so the service is redeclared as
// `specialUse` with the reason Google Play asks for. notifee also asks for exact alarms, which the
// app does not use (its scheduled notifications go through expo-notifications); that permission
// is removed so the store does not ask for a declaration.

const SERVICE = 'app.notifee.core.ForegroundService';
const SPECIAL_USE = 'android.permission.FOREGROUND_SERVICE_SPECIAL_USE';
const EXACT_ALARM = 'android.permission.SCHEDULE_EXACT_ALARM';

const withTimerForegroundService = (config, { subtype }) => {
  const withPermission = AndroidConfig.Permissions.withPermissions(config, [
    'android.permission.FOREGROUND_SERVICE',
    SPECIAL_USE,
  ]);
  return withAndroidManifest(withPermission, result => {
    const { manifest } = result.modResults;
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] ?? 'http://schemas.android.com/tools';
    manifest['uses-permission'] = [
      ...(manifest['uses-permission'] ?? []).filter(item => item.$['android:name'] !== EXACT_ALARM),
      { $: { 'android:name': EXACT_ALARM, 'tools:node': 'remove' } },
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
