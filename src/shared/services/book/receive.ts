import {
  applyMembership,
  applyNotes,
  collectionFromRow,
  type MembershipChange,
  membershipFromRow,
  type NoteOutcome,
  noteFromRow,
  savedFromRow,
} from '~/domain/book/rows';
import type { Collection } from '~/domain/book/types';
import { parseRecipe } from '~/domain/recipe/schema';
import type { Recipe } from '~/domain/recipe/types';
import { recipeFromRows, type RecipeRows } from '~/shared/api/recipeRows';
import { SyncFailure } from '~/shared/api/syncBackend';
import { reportError } from '~/shared/services/crashReporting';
import {
  devicePhoto,
  mergeRemote,
  PARTS_FIELD,
  pullChanges,
  readRecipeParts,
  type RemoteRow,
} from '~/shared/services/sync';
import { useCollectionsStore } from '~/shared/store/collections';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import {
  type QueuedChange,
  queueEntryId,
  type SyncTable,
  useSyncQueueStore,
} from '~/shared/store/syncQueue';

// The book from the server into the stores (plan 2.6): my recipes, rewritten recipes' originals
// and notes, saved recipes and collections that another device wrote. Each row is merged field by
// field with what still waits in this device's queue (docs/02-architecture.md, «Синхронізація
// «спершу на пристрої»», «Отримання»). Runs in the background after the queue was sent; nothing on
// screen waits for it, and cooking never does.

const pendingFor = (table: SyncTable) => {
  const entries = useSyncQueueStore.getState().entries;
  return (row: RemoteRow): QueuedChange | undefined =>
    entries.find(entry => entry.id === queueEntryId(table, row.key));
};

const photoFile = (file: string): string =>
  devicePhoto(file, usePhotoUploadsStore.getState().localByPath);

// A stored path back to the file this device picked, so the device keeps showing its own copy.
const withDevicePhotos = (recipe: Recipe): Recipe => ({
  ...recipe,
  ...(recipe.coverPhoto ? { coverPhoto: photoFile(recipe.coverPhoto) } : {}),
  steps: recipe.steps.map(step =>
    step.photo ? { ...step, photo: { ...step.photo, file: photoFile(step.photo.file) } } : step,
  ),
});

type Parts = Pick<RecipeRows, 'tracks' | 'ingredients' | 'steps'>;
const NO_PARTS: Parts = { tracks: [], ingredients: [], steps: [] };

// My recipes ------------------------------------------------------------------------------------

const receiveRecipes = () =>
  pullChanges('recipes', async rows => {
    const pending = pendingFor('recipes');
    const ids = rows
      .filter(row => !row.values.deleted_at)
      .map(row => row.key.id)
      .filter((id): id is string => !!id);
    const parts = await readRecipeParts(ids);
    const store = useOwnRecipesStore.getState();
    rows.forEach(row => {
      const id = row.key.id;
      if (!id) return;
      const remote = { ...row, values: { ...row.values, [PARTS_FIELD]: parts[id] ?? NO_PARTS } };
      const values = mergeRemote(remote, pending(row));
      if (values.deleted_at) {
        store.remove(id);
        return;
      }
      const recipeParts = (values[PARTS_FIELD] ?? NO_PARTS) as Parts;
      const parsed = recipeFromRows({
        recipe: { ...values, id } as RecipeRows['recipe'],
        tracks: recipeParts.tracks,
        ingredients: recipeParts.ingredients,
        steps: recipeParts.steps,
      });
      if (!parsed.ok) {
        reportError(new Error(parsed.error), 'sync.receive recipes');
        return;
      }
      const createdAt =
        typeof values.created_at === 'string' ? Date.parse(values.created_at) : Number.NaN;
      useOwnRecipesStore
        .getState()
        .save(withDevicePhotos(parsed.recipe), Number.isFinite(createdAt) ? createdAt : Date.now());
    });
  });

// Originals and notes of rewritten recipes --------------------------------------------------------

const receiveSnapshots = () =>
  pullChanges('recipe_snapshots', rows => {
    const pending = pendingFor('recipe_snapshots');
    rows.forEach(row => {
      const copyId = row.key.recipe_id;
      if (!copyId) return;
      const values = mergeRemote(row, pending(row));
      const notebook = useNotebookStore.getState();
      if (values.deleted_at) {
        notebook.remove(copyId);
        return;
      }
      const parsed = parseRecipe(values.original);
      if (!parsed.ok) {
        reportError(new Error(parsed.error), 'sync.receive recipe_snapshots');
        return;
      }
      notebook.save(copyId, {
        parentId: parsed.recipe.id,
        snapshot: parsed.recipe,
        notes: notebook.byRecipe[copyId]?.notes ?? [],
      });
    });
  });

// A note arrives after its recipe's original (both are queued together, the original first). A
// note whose original is not on the device is left out (припущення).
const receiveNotes = () =>
  pullChanges('notes', rows => {
    const pending = pendingFor('notes');
    const notebook = useNotebookStore.getState();
    const byRecipe = new Map<string, Exclude<NoteOutcome, null>[]>();
    const recipeOfNote = new Map(
      Object.entries(notebook.byRecipe).flatMap(([copyId, entry]) =>
        entry.notes.map(note => [note.id, copyId] as const),
      ),
    );
    rows.forEach(row => {
      const id = row.key.id;
      if (!id) return;
      const outcome = noteFromRow(id, mergeRemote(row, pending(row)));
      if (!outcome) return;
      const recipeId =
        outcome.kind === 'note'
          ? outcome.note.recipeId
          : (outcome.recipeId ?? recipeOfNote.get(id));
      if (!recipeId) return;
      byRecipe.set(recipeId, [...(byRecipe.get(recipeId) ?? []), outcome]);
    });
    byRecipe.forEach((outcomes, copyId) => {
      const entry = useNotebookStore.getState().byRecipe[copyId];
      if (!entry) return;
      useNotebookStore
        .getState()
        .save(copyId, { ...entry, notes: applyNotes(entry.notes, outcomes) });
    });
  });

// Saved recipes ----------------------------------------------------------------------------------

const receiveSaved = () =>
  pullChanges('saved_recipes', rows => {
    const pending = pendingFor('saved_recipes');
    rows.forEach(row => {
      const recipeId = row.key.recipe_id;
      if (!recipeId) return;
      const outcome = savedFromRow(mergeRemote(row, pending(row)));
      if (outcome.kind === 'deleted') useSavedRecipesStore.getState().remove(recipeId);
      else useSavedRecipesStore.getState().save(recipeId, outcome.savedAt);
    });
  });

// Collections ------------------------------------------------------------------------------------

const receiveCollections = () =>
  pullChanges('collections', rows => {
    const pending = pendingFor('collections');
    rows.forEach(row => {
      const id = row.key.id;
      if (!id) return;
      const store = useCollectionsStore.getState();
      const outcome = collectionFromRow(
        id,
        mergeRemote(row, pending(row)),
        store.byId[id],
        photoFile,
      );
      if (outcome?.kind === 'deleted') store.remove(id);
      else if (outcome) store.put(outcome.collection);
    });
  });

// The recipes of a collection arrive after the collection itself (pulled first). A row of a
// collection that is not on the device is left out (припущення).
const receiveMembership = () =>
  pullChanges('collection_recipes', rows => {
    const pending = pendingFor('collection_recipes');
    const byCollection = new Map<string, MembershipChange[]>();
    rows.forEach(row => {
      const { collection_id: collectionId, recipe_id: recipeId } = row.key;
      if (!collectionId || !recipeId) return;
      const change = membershipFromRow(recipeId, mergeRemote(row, pending(row)));
      byCollection.set(collectionId, [...(byCollection.get(collectionId) ?? []), change]);
    });
    byCollection.forEach((changes, collectionId) => {
      const current: Collection | undefined = useCollectionsStore.getState().byId[collectionId];
      if (current) useCollectionsStore.getState().put(applyMembership(current, changes));
    });
  });

// In this order: an original before its notes, a collection before its recipes.
const RECEIVERS: readonly (() => Promise<number>)[] = [
  receiveRecipes,
  receiveSnapshots,
  receiveNotes,
  receiveSaved,
  receiveCollections,
  receiveMembership,
];

// Every table of the book, one after another. The network going away stops the run quietly (the
// next one picks up from the cursors); any other failure is reported and the next table goes on.
export const receiveBook = async (): Promise<number> => {
  let total = 0;
  for (const receive of RECEIVERS) {
    try {
      total += await receive();
    } catch (error) {
      if (error instanceof SyncFailure && error.kind === 'network') return total;
      reportError(error, 'sync.receive book');
    }
  }
  return total;
};
