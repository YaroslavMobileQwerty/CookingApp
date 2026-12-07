import { useEffect } from 'react';

import { receiveBook } from '~/shared/services/book';
import { startSync } from '~/shared/services/sync';

// Runs from the root layout: sends queued offline changes whenever the device has an account and
// the network, then takes in the book other devices wrote (docs/02-architecture.md,
// «Синхронізація «спершу на пристрої»»).
const RECEIVERS = [receiveBook];

export const useSync = (): void => {
  useEffect(() => startSync(RECEIVERS), []);
};
