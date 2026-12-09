import * as StoreReview from 'expo-store-review';

import { reportError } from '~/shared/services/crashReporting';
import { requestStoreReview } from '~/shared/services/storeReview';

jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

describe('storeReview', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(StoreReview.isAvailableAsync).mockResolvedValue(true);
    jest.mocked(StoreReview.requestReview).mockResolvedValue();
  });

  it('asks the store for its rating dialog', async () => {
    await expect(requestStoreReview()).resolves.toBe(true);

    expect(StoreReview.requestReview).toHaveBeenCalledTimes(1);
  });

  it('does not ask where the store has no dialog', async () => {
    jest.mocked(StoreReview.isAvailableAsync).mockResolvedValue(false);

    await expect(requestStoreReview()).resolves.toBe(false);

    expect(StoreReview.requestReview).not.toHaveBeenCalled();
  });

  it('reports a failure instead of throwing', async () => {
    const error = new Error('no store');
    jest.mocked(StoreReview.requestReview).mockRejectedValue(error);

    await expect(requestStoreReview()).resolves.toBe(false);

    expect(reportError).toHaveBeenCalledWith(error, 'storeReview.request');
  });
});
