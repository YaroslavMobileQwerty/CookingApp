import { createMMKV } from 'react-native-mmkv';

// Small values that must survive a restart. Each owner prefixes its keys with its own name
// (`analytics.queue`), so owners never read each other's values.
export const storage = createMMKV({ id: 'app' });
