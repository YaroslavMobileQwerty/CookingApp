import { useStoreReviewStore } from '~/shared/store/storeReview';

describe('storeReview store', () => {
  beforeEach(() => {
    useStoreReviewStore.setState({ askedCount: 0 });
  });

  it('counts each request for the store rating dialog', () => {
    useStoreReviewStore.getState().markAsked();
    useStoreReviewStore.getState().markAsked();

    expect(useStoreReviewStore.getState().askedCount).toBe(2);
  });
});
