// Unistyles must be configured before any StyleSheet.create runs, so it loads ahead of the router.
import '~/shared/ui/styles/unistyles';
// Android's ongoing timer notification (a foreground service) registers before the app starts.
import '~/shared/services/notifications/entry';
import 'expo-router/entry';
