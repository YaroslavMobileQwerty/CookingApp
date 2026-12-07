import { useEffect } from 'react';

import { receiveBook } from '~/shared/services/book';
import { receiveHistory } from '~/shared/services/history';
import { startSync } from '~/shared/services/sync';

// Runs from the root layout: sends queued offline changes whenever the device has an account and
// the network, then takes in the book and the cooking history other devices wrote
// (docs/02-architecture.md, «Синхронізація «спершу на пристрої»»).
const RECEIVERS = [receiveBook, receiveHistory];

export const useSync = (): void => {
  useEffect(() => startSync(RECEIVERS), []);
};
