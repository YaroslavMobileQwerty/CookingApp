import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import {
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
import { useBook } from '~/shared/api/queries/recipes';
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
import { useDraftsStore } from '~/shared/store/drafts';
import { useHistoryStore } from '~/shared/store/history';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { useToastStore } from '~/shared/store/toast';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ListItem } from '~/shared/ui/components/ListItem';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { CollectionNameSheet, COLLECTION_CREATE_SHEET } from '~/widgets/CollectionNameSheet';
import { CollectionPickerSheet } from '~/widgets/CollectionPickerSheet';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import type { MenuItem } from '~/widgets/MenuSheet/types';
import { RecipeCard } from '~/widgets/RecipeCard';

import { BookCollections } from './sections/BookCollections';
import { BookFilters } from './sections/BookFilters';
import styles from './styles';

const SCREEN = 'H1';
// `book_searched` once the person stops typing, not on every letter.
const SEARCH_REPORT_DELAY_MS = 600;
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
  const openRecipeCreate = useRecipeCreateStore(state => state.open);
  const showToast = useToastStore(state => state.show);
  const openDraft = useOpenDraft();

  const [section, setSection] = useState<BookSection>('mine');
  const [sort, setSort] = useState<BookSort>('newest');
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState<Entry | null>(null);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [deleteFor, setDeleteFor] = useState<Entry | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // «позиція скролу кожного розділу зберігається».
  const offsets = useRef<Partial<Record<BookSection, number>>>({});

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
        coverPhoto: recipe.coverPhoto,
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
  }, [book.data, drafts, format, t]);

  const cookedCounts = useMemo(
    () =>
      history.reduce<Record<string, number>>((counts, entry) => {
        counts[entry.recipeId] = (counts[entry.recipeId] ?? 0) + 1;
        return counts;
      }, {}),
    [history],
  );

  const inSection = entries.filter(entry => entry.section === section);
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
        <StyledText variant="titleLg" accessibilityRole="header">
          {t('tabs.book')}
        </StyledText>
        {book.data && (
          <StyledText variant="meta" secondary testID="book-count">
            {t('book.count', { count: recipeCount })}
          </StyledText>
        )}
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
            <BookCollections
              collections={collections.map(collection => ({
                id: collection.id,
                name: collection.name,
                count: t('book.count', { count: visibleRecipeIds(collection, bookIds).length }),
              }))}
              onOpen={openCollection}
              onCreate={() => setIsCreateOpen(true)}
            />
            <BookFilters
              sections={BOOK_SECTIONS.map(value => ({ value, label: t(`book.sections.${value}`) }))}
              selected={section}
              onSelect={changeSection}
              onSort={() => setIsSortOpen(true)}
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
              hasDivider={index > 0}
              onPress={() => openEntry(entry, index)}
              onLongPress={() => openMenu(entry)}
              menuLabel={t('book.menu.title')}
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
          <View style={styles.history}>
            <ListItem
              title={t('book.addRecipe')}
              icon="plus"
              onPress={() => openRecipeCreate('book')}
              testID="book-add-recipe"
            />
            <ListItem
              hasDivider
              title={t('book.history')}
              icon="clock"
              onPress={openHistory}
              testID="book-history"
            />
          </View>
        </ScrollView>
      )}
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
