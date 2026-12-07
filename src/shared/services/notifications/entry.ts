import { registerOngoingBackgroundEvents, registerOngoingService } from './index';

// Loaded by the app entry before the router (F9): Android's ongoing timer notification is a
// foreground service, and it and its taps in the background must be registered before the app
// starts.
registerOngoingService();
registerOngoingBackgroundEvents();
