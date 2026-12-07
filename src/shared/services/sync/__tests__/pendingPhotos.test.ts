import { deletePendingPhoto, listPendingPhotos } from '~/shared/services/files';
import { storage } from '~/shared/services/storage';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';

import { cleanUpPendingPhotos, PENDING_PHOTO_GRACE_MS } from '~/shared/services/sync/pendingPhotos';

jest.mock('~/shared/services/files', () => ({
  listPendingPhotos: jest.fn(),
  deletePendingPhoto: jest.fn(),
}));

const NOW = 1_800_000_000_000;
const OLD = NOW - PENDING_PHOTO_GRACE_MS - 1;

describe('pending photo copies (П2, П10)', () => {
  beforeEach(() => {
    storage.clearAll();
    usePhotoUploadsStore.setState({ localByPath: {} });
    jest.mocked(deletePendingPhoto).mockClear();
  });

  it('deletes an old copy that nothing on the device points at, and forgets its upload', () => {
    jest.mocked(listPendingPhotos).mockReturnValue([{ uri: 'file:///p/a.jpg', modifiedAt: OLD }]);
    usePhotoUploadsStore.getState().remember('u1/r1/a.jpg', 'file:///p/a.jpg');

    expect(cleanUpPendingPhotos(NOW)).toBe(1);
    expect(deletePendingPhoto).toHaveBeenCalledWith('file:///p/a.jpg');
    expect(usePhotoUploadsStore.getState().localByPath).toEqual({});
  });

  it('keeps a copy a recipe, a draft or a queued change still points at', () => {
    jest.mocked(listPendingPhotos).mockReturnValue([{ uri: 'file:///p/b.jpg', modifiedAt: OLD }]);
    storage.set('store.syncQueue', JSON.stringify({ state: { cover: 'file:///p/b.jpg' } }));

    expect(cleanUpPendingPhotos(NOW)).toBe(0);
    expect(deletePendingPhoto).not.toHaveBeenCalled();
  });

  it('keeps a fresh copy an open editor may still hold', () => {
    jest
      .mocked(listPendingPhotos)
      .mockReturnValue([{ uri: 'file:///p/c.jpg', modifiedAt: NOW - 1000 }]);

    expect(cleanUpPendingPhotos(NOW)).toBe(0);
  });
});
