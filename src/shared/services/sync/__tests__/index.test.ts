import { getSupabase } from '~/shared/api/client';
import { createSupabaseBackend } from '~/shared/api/syncBackend';
import { pullChanges, startSync, syncNow } from '~/shared/services/sync';
import { storage } from '~/shared/services/storage';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { requestModeration } from '~/shared/api/moderation';
import { useAuthStore } from '~/shared/store/auth';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

jest.mock('~/shared/api/client', () => ({ getSupabase: jest.fn(() => null) }));
jest.mock('~/shared/api/moderation', () => ({
  requestModeration: jest.fn(() => Promise.resolve()),
}));
jest.mock('~/shared/services/ids', () => ({ newUuid: () => 'photo-1' }));
jest.mock('~/shared/api/syncBackend', () => ({
  ...jest.requireActual('~/shared/api/syncBackend'),
  createSupabaseBackend: jest.fn(),
}));

const fakeBackend = () => ({
  read: jest.fn().mockResolvedValue(null),
  insert: jest.fn().mockResolvedValue({ status: 'ok', updatedAt: 't1' }),
  update: jest.fn(),
  replaceParts: jest.fn(),
  pull: jest.fn().mockResolvedValue([]),
  readParts: jest.fn().mockResolvedValue({}),
  uploadPhoto: jest.fn().mockResolvedValue(undefined),
});

beforeEach(() => {
  useSyncQueueStore.setState({ entries: [] });
  useSyncQueueStore.getState().enqueue('notes', { id: 'n1' }, { text: 'Більше солі' }, 100);
  useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
});

describe('syncNow', () => {
  it('leaves the queue alone in a build without a Supabase project', async () => {
    await syncNow();

    expect(createSupabaseBackend).not.toHaveBeenCalled();
    expect(useSyncQueueStore.getState().entries).toHaveLength(1);
  });

  it('waits for the account', async () => {
    jest.mocked(getSupabase).mockReturnValue({} as ReturnType<typeof getSupabase>);
    useAuthStore.setState({ status: 'loading', user: null });

    await syncNow();

    expect(useSyncQueueStore.getState().entries).toHaveLength(1);
  });

  it('sends the queue once there is an account and a project', async () => {
    jest.mocked(getSupabase).mockReturnValue({} as ReturnType<typeof getSupabase>);
    const backend = fakeBackend();
    jest.mocked(createSupabaseBackend).mockReturnValue(backend);

    await syncNow();

    expect(backend.insert).toHaveBeenCalledWith(
      'notes',
      { id: 'n1' },
      { text: 'Більше солі' },
      { text: 100 },
    );
    expect(useSyncQueueStore.getState().entries).toEqual([]);
  });

  it('4.1 · asks for the AI check of public recipes that reached the server, not private ones', async () => {
    jest.mocked(getSupabase).mockReturnValue({} as ReturnType<typeof getSupabase>);
    jest.mocked(createSupabaseBackend).mockReturnValue(fakeBackend());
    useOwnRecipesStore.setState({
      byId: {
        pub: { visibility: 'public' },
        priv: { visibility: 'private' },
      } as unknown as ReturnType<typeof useOwnRecipesStore.getState>['byId'],
    });
    useSyncQueueStore.getState().enqueue('recipes', { id: 'pub' }, { title: 'Борщ' }, 101);
    useSyncQueueStore.getState().enqueue('recipes', { id: 'priv' }, { title: 'Мій' }, 102);

    await syncNow();

    expect(requestModeration).toHaveBeenCalledTimes(1);
    expect(requestModeration).toHaveBeenCalledWith('pub');
  });

  it('П10 · uploads a device photo before the row and sends its stored path', async () => {
    jest.mocked(getSupabase).mockReturnValue({} as ReturnType<typeof getSupabase>);
    const backend = fakeBackend();
    jest.mocked(createSupabaseBackend).mockReturnValue(backend);
    usePhotoUploadsStore.setState({ localByPath: {} });
    useSyncQueueStore.setState({ entries: [] });
    useSyncQueueStore
      .getState()
      .enqueue('collections', { id: 'c1' }, { cover: { file: 'file:///cache/c.jpg' } }, 100);

    await syncNow();

    expect(backend.uploadPhoto).toHaveBeenCalledWith(
      'file:///cache/c.jpg',
      'u1/collections/c1/photo-1.jpg',
    );
    expect(backend.insert).toHaveBeenCalledWith(
      'collections',
      { id: 'c1' },
      { cover: { file: 'u1/collections/c1/photo-1.jpg' } },
      { cover: 100 },
    );
    expect(usePhotoUploadsStore.getState().localByPath).toEqual({
      'u1/collections/c1/photo-1.jpg': 'file:///cache/c.jpg',
    });
    expect(useSyncQueueStore.getState().entries).toEqual([]);
  });
});

describe('pullChanges', () => {
  beforeEach(() => {
    storage.clearAll();
    jest.mocked(getSupabase).mockReturnValue({} as ReturnType<typeof getSupabase>);
  });

  it('2.6 · pulls only my own recipes, with a cursor of this account', async () => {
    const backend = fakeBackend();
    backend.pull.mockResolvedValueOnce([
      { key: { id: 'r1' }, values: {}, clock: {}, updatedAt: '2026-12-06T10:00:00Z' },
    ]);
    jest.mocked(createSupabaseBackend).mockReturnValue(backend);

    await pullChanges('recipes', () => undefined);

    expect(backend.pull).toHaveBeenCalledWith('recipes', ['id'], null, 200, {
      eq: { author_id: 'u1' },
    });
    expect(storage.getString('sync.cursor.u1.recipes')).toBe('2026-12-06T10:00:00Z');
  });

  it('2.6 · pulls the notebook originals of my own recipes only', async () => {
    const backend = fakeBackend();
    jest.mocked(createSupabaseBackend).mockReturnValue(backend);

    await pullChanges('recipe_snapshots', () => undefined);

    expect(backend.pull).toHaveBeenCalledWith('recipe_snapshots', ['recipe_id'], null, 200, {
      embed: 'recipes',
      eq: { 'recipes.author_id': 'u1' },
    });
  });

  it('2.6 · another account on the device starts from the beginning', async () => {
    storage.set('sync.cursor.u1.notes', '2026-12-06T10:00:00Z');
    const backend = fakeBackend();
    jest.mocked(createSupabaseBackend).mockReturnValue(backend);
    useAuthStore.setState({ status: 'ready', user: { id: 'u2', isAnonymous: false } });

    await pullChanges('notes', () => undefined);

    expect(backend.pull).toHaveBeenCalledWith('notes', ['id'], null, 200, undefined);
  });
});

describe('startSync', () => {
  it('2.6 · receives the book after sending the queue on start, not after every local change', async () => {
    jest.mocked(getSupabase).mockReturnValue({} as ReturnType<typeof getSupabase>);
    jest.mocked(createSupabaseBackend).mockReturnValue(fakeBackend());
    const receive = jest.fn().mockResolvedValue(0);

    const stop = startSync([receive]);
    await syncNow();
    expect(receive).toHaveBeenCalledTimes(1);

    useSyncQueueStore.getState().enqueue('notes', { id: 'n2' }, { text: 'Ще' }, 300);
    await syncNow();
    expect(receive).toHaveBeenCalledTimes(1);

    await syncNow({ receive: true });
    expect(receive).toHaveBeenCalledTimes(2);
    stop();
  });
});
