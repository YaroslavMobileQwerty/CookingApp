import { SyncFailure } from '~/shared/api/syncBackend';
import { PARTS_FIELD } from '~/shared/services/sync/engine';
import {
  findUploaded,
  isDeviceFile,
  type PhotoContext,
  withStoredPhotos,
} from '~/shared/services/sync/photos';
import {
  type QueuedChange,
  queueEntryId,
  type RowKey,
  type SyncTable,
} from '~/shared/store/syncQueue';

const change = (table: SyncTable, key: RowKey, values: Record<string, unknown>): QueuedChange => ({
  id: queueEntryId(table, key),
  table,
  key,
  attempts: 0,
  values,
  clock: Object.fromEntries(Object.keys(values).map(field => [field, 10])),
});

const contextWith = (overrides: Partial<PhotoContext> = {}) => {
  const localByPath: Record<string, string> = {};
  let counter = 0;
  const context: PhotoContext = {
    userId: 'u1',
    upload: jest.fn().mockResolvedValue(undefined),
    uploaded: (folder, localUri) => findUploaded(localByPath, folder, localUri),
    remember: (path, localUri) => {
      localByPath[path] = localUri;
    },
    newName: () => `p${(counter += 1)}`,
    onDropped: jest.fn(),
    ...overrides,
  };
  return { context, localByPath };
};

const recipeChange = () =>
  change(
    'recipes',
    { id: 'r1' },
    {
      title: 'Борщ',
      cover_photo: { file: 'file:///cache/ImagePicker/cover.jpg' },
      [PARTS_FIELD]: {
        tracks: [],
        ingredients: [],
        steps: [
          { id: 's1', photo: { file: 'file:///cache/ImagePicker/step.png', author: 'Я' } },
          { id: 's2', photo: null },
          { id: 's3', photo: { file: 'u1/r1/old.jpg' } },
        ],
      },
    },
  );

describe('withStoredPhotos', () => {
  it('П10 · uploads a recipe cover and step photos into the recipe folder and sends the paths', async () => {
    const { context, localByPath } = contextWith();

    const sent = await withStoredPhotos(recipeChange(), context);

    expect(context.upload).toHaveBeenCalledWith(
      'file:///cache/ImagePicker/step.png',
      'u1/r1/p1.png',
    );
    expect(context.upload).toHaveBeenCalledWith(
      'file:///cache/ImagePicker/cover.jpg',
      'u1/r1/p2.jpg',
    );
    expect(sent.values.cover_photo).toEqual({ file: 'u1/r1/p2.jpg' });
    expect((sent.values[PARTS_FIELD] as { steps: unknown[] }).steps).toEqual([
      { id: 's1', photo: { file: 'u1/r1/p1.png', author: 'Я' } },
      { id: 's2', photo: null },
      { id: 's3', photo: { file: 'u1/r1/old.jpg' } },
    ]);
    expect(localByPath).toEqual({
      'u1/r1/p1.png': 'file:///cache/ImagePicker/step.png',
      'u1/r1/p2.jpg': 'file:///cache/ImagePicker/cover.jpg',
    });
  });

  it('П10 · uploads a file once per folder: saving the recipe again sends the same path', async () => {
    const { context } = contextWith();
    await withStoredPhotos(recipeChange(), context);

    const again = await withStoredPhotos(recipeChange(), context);

    expect(context.upload).toHaveBeenCalledTimes(2);
    expect(again.values.cover_photo).toEqual({ file: 'u1/r1/p2.jpg' });
  });

  it('П10 · uploads the same file again for another account', async () => {
    const { context, localByPath } = contextWith();
    await withStoredPhotos(recipeChange(), context);

    await withStoredPhotos(recipeChange(), { ...context, userId: 'u2' });

    expect(context.upload).toHaveBeenCalledTimes(4);
    expect(Object.keys(localByPath)).toContain('u2/r1/p4.jpg');
  });

  it('П10 · a collection cover goes to the owner-only collections folder', async () => {
    const { context } = contextWith();

    const sent = await withStoredPhotos(
      change('collections', { id: 'c1' }, { cover: { file: 'file:///cache/c.webp' } }),
      context,
    );

    expect(sent.values.cover).toEqual({ file: 'u1/collections/c1/p1.webp' });
  });

  it('Т94 · a cooked photo of the history goes to the owner-only history folder', async () => {
    const { context } = contextWith();
    const photo = { file: 'file:///cache/dish.jpg', caption: 'Вийшло', isPublic: false };

    const sent = await withStoredPhotos(
      change('cooking_history', { id: 's1:r1' }, { photo }),
      context,
    );

    expect(sent.values.photo).toEqual({ ...photo, file: 'u1/history/p1.jpg' });
  });

  it('Т94 · a cooked photo that can never upload is left out of the history row', async () => {
    const { context } = contextWith({
      upload: jest.fn().mockRejectedValue(new SyncFailure('rejected', 'Photo file is gone')),
    });

    const sent = await withStoredPhotos(
      change('cooking_history', { id: 's1:r1' }, { rating: 4, photo: { file: 'file:///x.jpg' } }),
      context,
    );

    expect(sent.values).toEqual({ rating: 4 });
    expect(sent.clock).toEqual({ rating: 10 });
    expect(context.onDropped).toHaveBeenCalled();
  });

  it('leaves other tables and stored or recipe covers alone', async () => {
    const { context } = contextWith();
    const note = change('notes', { id: 'n1' }, { text: 'file:///not-a-photo' });
    const cover = change('collections', { id: 'c1' }, { cover: { recipeId: 'r1' } });

    expect(await withStoredPhotos(note, context)).toBe(note);
    expect((await withStoredPhotos(cover, context)).values).toEqual(cover.values);
    expect(context.upload).not.toHaveBeenCalled();
  });

  it('П10 · without the network the change waits: the failure goes up', async () => {
    const { context } = contextWith({
      upload: jest.fn().mockRejectedValue(new SyncFailure('network', 'offline')),
    });

    await expect(withStoredPhotos(recipeChange(), context)).rejects.toMatchObject({
      kind: 'network',
    });
  });

  it('П10 · a photo that can never upload is left out of the row and reported', async () => {
    const { context } = contextWith({
      upload: jest.fn().mockRejectedValue(new SyncFailure('rejected', 'Photo file is gone')),
    });

    const sent = await withStoredPhotos(recipeChange(), context);

    expect(sent.values).not.toHaveProperty('cover_photo');
    expect(sent.clock).not.toHaveProperty('cover_photo');
    expect(sent.values.title).toBe('Борщ');
    expect(
      (sent.values[PARTS_FIELD] as { steps: { photo: unknown }[] }).steps[0]?.photo,
    ).toBeNull();
    expect(context.onDropped).toHaveBeenCalledTimes(2);
  });
});

describe('device files', () => {
  it('tells a device file from a stored path', () => {
    expect(isDeviceFile('file:///a.jpg')).toBe(true);
    expect(isDeviceFile('/var/mobile/a.jpg')).toBe(true);
    expect(isDeviceFile('content://media/1')).toBe(true);
    expect(isDeviceFile('u1/r1/a.jpg')).toBe(false);
    expect(isDeviceFile('base/r1/a.jpg')).toBe(false);
  });
});
