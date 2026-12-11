import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { cardPhoto, cookedDay, latestCookedPhotos, recentCookings } from '~/domain/book/history';
import {
  coverOf,
  isInSection,
  matchesQuery,
  ownSection,
  recipeItem,
  sortItems,
  visibleRecipeIds,
} from '~/domain/book/list';
import {
  BOOK_SECTIONS,
  BOOK_SORTS,
  type BookItem,
  type BookSection,
  type BookSort,
} from '~/domain/book/types';
import { parallelTimers, plan } from '~/domain/cooking/planner';
import { mainProcess, type ProcessGroup } from '~/domain/cooking/process';
import type { Recipe } from '~/domain/recipe/types';
import { useBook, useRecipesById } from '~/shared/api/queries/recipes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useOpenDraft } from '~/shared/hooks/useOpenDraft';
import { track } from '~/shared/services/analytics';
import {
  addToCollection,
  createCollection,
  deleteOwnRecipe,
  discardDraft,
  saveRecipe,
  unsaveRecipe,
} from '~/shared/services/book';
import { shareRecipe } from '~/shared/services/share';
import { sortedCollections, useCollectionsStore } from '~/shared/store/collections';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { useDraftsStore } from '~/shared/store/drafts';
import { useHistoryStore } from '~/shared/store/history';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { useToastStore } from '~/shared/store/toast';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { CollectionNameSheet, COLLECTION_CREATE_SHEET } from '~/widgets/CollectionNameSheet';
import { CollectionPickerSheet } from '~/widgets/CollectionPickerSheet';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import type { MenuItem } from '~/widgets/MenuSheet/types';
import { PlusButton } from '~/widgets/PlusButton';
import { RecipeCard } from '~/widgets/RecipeCard';

import { BookTabs } from './sections/BookTabs';
import { CollectionShelf } from './sections/CollectionShelf';
import { RecentlyCooked } from './sections/RecentlyCooked';
import type { RecentDish } from './sections/RecentlyCooked/types';
import styles from './styles';

const SCREEN = 'H1';
// `book_searched` once the person stops typing, not on every letter.
const SEARCH_REPORT_DELAY_MS = 600;
// «Нещодавно готували» shows this many recipes.
const RECENT_LIMIT = 3;
// H3 lists cooked recipes; `book_recipe_tapped` names it as the section, from H1 too.
const HISTORY_SECTION = 'history';
// H1 «Усі»: the hand-written mark of where each recipe came from.
const MARK_ACCENT = { mine: false, saved: false, rewritten: true } as const;
type MarkedSection = keyof typeof MARK_ACCENT;
const isMarked = (from: BookSection): from is MarkedSection => from in MARK_ACCENT;
export const BOOK_SORT_SHEET = 'sheet_sort';
export const BOOK_RECIPE_MENU_SHEET = 'sheet_book_recipe_menu';
export const BOOK_DELETE_SHEET = 'sheet_recipe_delete_confirm';

type MenuKey = 'collection' | 'share' | 'unsave' | 'delete';

interface Entry extends BookItem {
  section: BookSection;
  recipe?: Recipe;
  meta: string;
  parallel?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
}

// H1 · Книга (docs/06-interactions/H-book.md). Everything here is on the device: the book works
// offline.
export const BookScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { theme } = useUnistyles();
  const book = useBook();
  const drafts = useDraftsStore(state => state.byId);
  const collectionsById = useCollectionsStore(state => state.byId);
  const history = useHistoryStore(state => state.entries);
  const isCooking = useCookingSessionStore(state => selectActiveSession(state) !== null);
  const openRecipeCreate = useRecipeCreateStore(state => state.open);
  const showToast = useToastStore(state => state.show);
  const openDraft = useOpenDraft();

  const [section, setSection] = useState<BookSection>('all');
  const [sort, setSort] = useState<BookSort>('newest');
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState<Entry | null>(null);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [deleteFor, setDeleteFor] = useState<Entry | null>(null);
  // «сьогодні», «учора» count from when the book was opened.
  const [openedAt] = useState(Date.now);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // «позиція скролу кожного розділу зберігається».
  const offsets = useRef<Partial<Record<BookSection, number>>>({});

  // A recipe without a cover shows my newest photo of it from F7 (H1 «Картка рецепта»).
  const cookedPhotos = useMemo(() => latestCookedPhotos(history), [history]);

  const entries = useMemo<Entry[]>(() => {
    if (!book.data) return [];
    const recipeEntry = (recipe: Recipe, addedAt: number, from: BookSection): Entry => {
      const schedule = plan([recipe]);
      const parallel = parallelTimers([recipe], schedule);
      return {
        ...recipeItem(recipe, addedAt),
        section: from,
        recipe,
        meta: format.duration(schedule.totalSec),
        parallel: parallel > 1 ? t('book.parallel', { count: parallel }) : undefined,
        process: mainProcess(recipe),
        coverPhoto: cardPhoto(recipe, cookedPhotos),
        coverBlurhash: recipe.coverBlurhash,
      };
    };
    return [
      ...book.data.own.map(item => recipeEntry(item.recipe, item.addedAt, ownSection(item.recipe))),
      ...book.data.saved.map(item => recipeEntry(item.recipe, item.addedAt, 'saved')),
      ...Object.values(drafts).map(draft => ({
        id: draft.id,
        title: draft.title.trim() || t('editor.untitled'),
        ingredientNames: draft.ingredients.map(item => item.name),
        addedAt: draft.updatedAt,
        section: 'drafts' as const,
        meta: t(`editor.steps.${draft.step}`),
        process: 'other' as ProcessGroup,
        coverPhoto: draft.coverPhoto,
      })),
    ];
  }, [book.data, drafts, format, t, cookedPhotos]);

  const cookedCounts = useMemo(
    () =>
      history.reduce<Record<string, number>>((counts, entry) => {
        counts[entry.recipeId] = (counts[entry.recipeId] ?? 0) + 1;
        return counts;
      }, {}),
    [history],
  );

  const inSection = entries.filter(entry => isInSection(entry.section, section));
  const shown = sortItems(
    inSection.filter(entry => matchesQuery(entry, query)),
    sort,
    cookedCounts,
    i18n.language,
  );
  const bookIds = useMemo(
    () => new Set(entries.filter(entry => entry.section !== 'drafts').map(entry => entry.id)),
    [entries],
  );
  const collections = sortedCollections(collectionsById);
  const recipeCount = bookIds.size;
  const recipesById = useMemo(
    () => new Map(entries.flatMap(entry => (entry.recipe ? [[entry.id, entry.recipe]] : []))),
    [entries],
  );
  // While a search is typed, the list stands right under the field (assumption).
  const isSearching = query.trim().length > 0;
  const variantStyles = styles.useVariants({ isRaised: isCooking });

  // Built once per language: an Intl formatter is slow to build on Hermes for Android.
  const dayNames = useMemo(
    () => ({
      weekday: new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }),
      date: new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' }),
    }),
    [i18n.language],
  );

  // H1 «Колекція» on the shelf: its cover, else the cover recipe's process.
  const shelf = collections.map(collection => {
    const cover = coverOf(collection, bookIds);
    const coverRecipe = cover?.kind === 'recipe' ? recipesById.get(cover.recipeId) : undefined;
    return {
      id: collection.id,
      name: collection.name,
      count: t('book.count', { count: visibleRecipeIds(collection, bookIds).length }),
      coverPhoto:
        cover?.kind === 'photo' ? cover.uri : coverRecipe && cardPhoto(coverRecipe, cookedPhotos),
      process: coverRecipe ? mainProcess(coverRecipe) : ('other' as ProcessGroup),
    };
  });

  // H1 «Нещодавно готували»: the latest cooking of each recipe, with its cover even when the
  // recipe is not in the book.
  const recentEntries = useMemo(() => recentCookings(history, RECENT_LIMIT), [history]);
  const recentRecipes = useRecipesById(recentEntries.map(entry => entry.recipeId));
  const recent = useMemo<RecentDish[]>(() => {
    const dayName = (at: number) => {
      const day = cookedDay(at, openedAt);
      if (day === 'today' || day === 'yesterday') return t(`book.recent.${day}` as const);
      return (day === 'week' ? dayNames.weekday : dayNames.date).format(new Date(at));
    };
    return recentEntries.map(entry => {
      const recipe = recentRecipes.get(entry.recipeId);
      return {
        id: entry.id,
        recipeId: entry.recipeId,
        title: recipe?.title ?? entry.title,
        when: dayName(entry.cookedAt),
        // That cooking's photo; else the cover; else my newest photo of the dish.
        photo:
          entry.photo?.uri ??
          cardPhoto({ id: entry.recipeId, coverPhoto: recipe?.coverPhoto }, cookedPhotos),
        process: recipe ? mainProcess(recipe) : 'other',
      };
    });
  }, [recentEntries, recentRecipes, dayNames, t, openedAt, cookedPhotos]);

  // H1 «Поле пошуку»: reported once the typing stops.
  const shownCount = shown.length;
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return undefined;
    const timer = setTimeout(
      () => track('book_searched', { query_length: trimmed.length, results_count: shownCount }),
      SEARCH_REPORT_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [query, shownCount]);

  // Back to where this section was scrolled.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: offsets.current[section] ?? 0, animated: false });
  }, [section]);

  const changeSection = (next: BookSection) => {
    if (next === section) return;
    setSection(next);
    track('book_section_changed', { section: next });
  };

  const openEntry = (entry: Entry, position: number) => {
    if (entry.section === 'drafts') {
      const draft = drafts[entry.id];
      track('recipe_draft_resumed', { recipe_id: entry.id });
      if (draft) openDraft(draft);
      return;
    }
    track('book_recipe_tapped', { recipe_id: entry.id, section: entry.section, position });
    router.push({ pathname: '/recipe/[id]', params: { id: entry.id } });
  };

  const openMenu = (entry: Entry) => {
    setMenuFor(entry);
    track('book_recipe_menu_opened', { recipe_id: entry.id, section: entry.section });
  };

  const menuItems = (entry: Entry): MenuItem<MenuKey>[] => {
    if (entry.section === 'drafts') {
      return [{ key: 'delete', label: t('book.menu.delete'), icon: 'trash', isDanger: true }];
    }
    const isPrivate = entry.recipe?.visibility === 'private';
    return [
      { key: 'collection', label: t('book.menu.addToCollection'), icon: 'bookmark' },
      {
        key: 'share',
        label: t('book.menu.share'),
        icon: 'share',
        isDisabled: isPrivate,
        subtitle: isPrivate ? t('recipe.menu.privateHint') : undefined,
      },
      entry.section === 'saved'
        ? { key: 'unsave', label: t('book.menu.unsave'), icon: 'trash', isDanger: true }
        : { key: 'delete', label: t('book.menu.delete'), icon: 'trash', isDanger: true },
    ];
  };

  const selectMenu = (key: MenuKey) => {
    const entry = menuFor;
    setMenuFor(null);
    if (!entry) return;
    if (key === 'collection') setPickerFor(entry.id);
    if (key === 'share' && entry.recipe) {
      const recipe = entry.recipe;
      void shareRecipe({ title: recipe.title, recipeId: recipe.id }).then(shared => {
        if (shared) track('recipe_shared', { recipe_id: recipe.id, source: 'book' });
      });
    }
    if (key === 'delete') setDeleteFor(entry);
    if (key === 'unsave') {
      // «Для збережених — одразу, з тостом «Скасувати»».
      unsaveRecipe(entry.id, Date.now());
      track('recipe_unsaved', { recipe_id: entry.id, source: 'book' });
      showToast(t('book.unsaved'), {
        label: t('common.undo'),
        onPress: () => saveRecipe(entry.id, entry.addedAt),
      });
    }
  };

  const confirmDelete = () => {
    const entry = deleteFor;
    setDeleteFor(null);
    if (!entry) return;
    if (entry.section === 'drafts') {
      discardDraft(entry.id);
      return;
    }
    deleteOwnRecipe(entry.id, Date.now());
    track('recipe_deleted', { recipe_id: entry.id });
  };

  const pickCollection = (collectionId: string) => {
    const recipeId = pickerFor;
    setPickerFor(null);
    if (!recipeId) return;
    addToCollection(collectionId, [recipeId], Date.now());
    track('collection_recipe_added', {
      collection_id: collectionId,
      recipe_id: recipeId,
      source: 'book',
    });
  };

  const createInPicker = (name: string) => {
    const recipeId = pickerFor;
    setPickerFor(null);
    if (!recipeId) return;
    const collection = createCollection(name, Date.now(), recipeId);
    track('collection_created', { source: 'picker' });
    track('collection_recipe_added', {
      collection_id: collection.id,
      recipe_id: recipeId,
      source: 'book',
    });
  };

  const create = (name: string) => {
    setIsCreateOpen(false);
    createCollection(name, Date.now());
    track('collection_created', { source: 'book' });
  };

  const openCollection = (collectionId: string) => {
    track('collection_opened', { collection_id: collectionId, source: 'book' });
    router.push({ pathname: '/book/collection/[id]', params: { id: collectionId } });
  };

  const pickSort = (next: BookSort) => {
    setIsSortOpen(false);
    setSort(next);
    track('book_sort_changed', { sort: next });
  };

  const openHistory = () => {
    track('history_opened');
    router.push('/book/history');
  };

  // «Нещодавно готували» · a recipe: D1, as from H3.
  const openRecent = (dish: RecentDish, position: number) => {
    track('book_recipe_tapped', { recipe_id: dish.recipeId, section: HISTORY_SECTION, position });
    router.push({ pathname: '/recipe/[id]', params: { id: dish.recipeId } });
  };

  // H1 «Кнопка порожнього стану»: «Знайти рецепти» goes to «Пошук», «Написати перший» to E1.
  const emptyAction =
    section === 'saved' || section === 'rewritten'
      ? {
          label: t('book.empty.find'),
          onPress: () => {
            track('empty_state_cta_tapped', { screen: SCREEN, cta: 'find_recipes' });
            router.navigate('/search');
          },
        }
      : {
          label: t('book.empty.write'),
          onPress: () => {
            track('empty_state_cta_tapped', { screen: SCREEN, cta: 'write_first' });
            openRecipeCreate('book');
          },
        };

  return (
    <Screen hasTopInset testID="screen-H1">
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.title}>
            <StyledText variant="titleLg" accessibilityRole="header">
              {t('tabs.book')}
            </StyledText>
            {book.data && (
              <StyledText variant="meta" secondary testID="book-count">
                {t('book.count', { count: recipeCount })}
              </StyledText>
            )}
          </View>
          <IconButton
            icon="filter"
            accessibilityLabel={t('book.sortSheet')}
            onPress={() => setIsSortOpen(true)}
            testID="book-sort"
          />
        </View>
        {/* Pinned above the list, so the keyboard never covers it. */}
        <TextInputField
          value={query}
          onChangeText={setQuery}
          placeholder={t('book.searchPlaceholder')}
          icon="search"
          returnKeyType="search"
          testID="book-search"
        />
      </View>
      {book.isPending ? (
        <View style={styles.loading} testID="book-loading">
          <Skeleton height={theme.metrics.photoThumb} />
          <Skeleton height={theme.metrics.photoThumb} />
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          scrollEventThrottle={64}
          onScroll={event => {
            offsets.current[section] = event.nativeEvent.contentOffset.y;
          }}
        >
          <View style={styles.tools}>
            {!isSearching && shelf.length > 0 && (
              <CollectionShelf collections={shelf} onOpen={openCollection} />
            )}
            {!isSearching && recent.length > 0 && (
              <RecentlyCooked dishes={recent} onOpen={openRecent} onOpenHistory={openHistory} />
            )}
            <BookTabs
              sections={BOOK_SECTIONS.map(value => ({ value, label: t(`book.sections.${value}`) }))}
              selected={section}
              onSelect={changeSection}
              onCreateCollection={() => setIsCreateOpen(true)}
            />
          </View>
          {shown.map((entry, index) => (
            <RecipeCard
              key={entry.id}
              title={entry.title}
              meta={entry.meta}
              parallel={entry.parallel}
              process={entry.process}
              coverPhoto={entry.coverPhoto}
              coverBlurhash={entry.coverBlurhash}
              hasDivider={index > 0}
              onPress={() => openEntry(entry, index)}
              onLongPress={() => openMenu(entry)}
              menuLabel={t('book.menu.title')}
              mark={
                section === 'all' && isMarked(entry.section)
                  ? {
                      label: t(`book.marks.${entry.section}`),
                      isAccent: MARK_ACCENT[entry.section],
                    }
                  : undefined
              }
              testID={`book-recipe-${entry.id}`}
            />
          ))}
          {shown.length === 0 && (
            <View style={styles.empty}>
              {inSection.length > 0 ? (
                <EmptyState
                  icon="search"
                  title={t('book.empty.noResults')}
                  message={t('book.empty.noResultsHint')}
                  action={{ label: t('book.empty.clearSearch'), onPress: () => setQuery('') }}
                  testID="book-no-results"
                />
              ) : (
                <EmptyState
                  icon="book"
                  title={t(`book.empty.${section}.title`)}
                  message={t(`book.empty.${section}.message`)}
                  action={emptyAction}
                  testID={`book-empty-${section}`}
                />
              )}
            </View>
          )}
        </ScrollView>
      )}
      {/* H1 «+»: a new recipe (E1), over the list like the «+» of the shopping list. */}
      <View style={variantStyles.add}>
        <PlusButton
          accessibilityLabel={t('book.addRecipe')}
          onPress={() => openRecipeCreate('book')}
          testID="book-add-recipe"
        />
      </View>
      <MenuSheet
        code={BOOK_RECIPE_MENU_SHEET}
        isOpen={menuFor !== null}
        title={menuFor?.title}
        items={menuFor ? menuItems(menuFor) : []}
        onSelect={selectMenu}
        onDismiss={() => setMenuFor(null)}
        testID="book-menu"
      />
      <MenuSheet
        code={BOOK_SORT_SHEET}
        isOpen={isSortOpen}
        title={t('book.sortSheet')}
        items={BOOK_SORTS.map(value => ({
          key: value,
          label: t(`book.sort.${value}`),
          icon: value === sort ? 'check' : undefined,
        }))}
        onSelect={pickSort}
        onDismiss={() => setIsSortOpen(false)}
        testID="book-sort-sheet"
      />
      <ConfirmSheet
        code={BOOK_DELETE_SHEET}
        isOpen={deleteFor !== null}
        title={
          deleteFor?.section === 'drafts' ? t('book.deleteDraft.title') : t('recipe.delete.title')
        }
        message={deleteFor?.section === 'drafts' ? undefined : t('recipe.delete.message')}
        confirmLabel={t('book.menu.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onDismiss={() => setDeleteFor(null)}
        testID="book-delete"
      />
      <CollectionPickerSheet
        isOpen={pickerFor !== null}
        collections={collections.map(collection => ({
          id: collection.id,
          name: collection.name,
          hasRecipe: pickerFor ? collection.recipeIds.includes(pickerFor) : false,
        }))}
        onPick={pickCollection}
        onCreate={createInPicker}
        onDismiss={() => setPickerFor(null)}
      />
      <CollectionNameSheet
        code={COLLECTION_CREATE_SHEET}
        isOpen={isCreateOpen}
        title={t('book.collections.new')}
        submitLabel={t('book.collections.submitCreate')}
        initialName=""
        onSubmit={create}
        onDismiss={() => setIsCreateOpen(false)}
      />
    </Screen>
  );
};
