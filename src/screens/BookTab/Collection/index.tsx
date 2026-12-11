import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { cardPhoto, latestCookedPhotos } from '~/domain/book/history';
import { coverOf, visibleRecipeIds } from '~/domain/book/list';
import { parallelTimers, plan } from '~/domain/cooking/planner';
import { mainProcess } from '~/domain/cooking/process';
import type { Recipe } from '~/domain/recipe/types';
import { useBook } from '~/shared/api/queries/recipes';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { track } from '~/shared/services/analytics';
import {
  addToCollection,
  deleteCollection,
  removeFromCollection,
  renameCollection,
  reorderCollection,
  restoreToCollection,
  setCollectionCover,
} from '~/shared/services/book';
import { pickPhoto } from '~/shared/services/photo';
import { shareCollection } from '~/shared/services/share';
import { useCollectionsStore } from '~/shared/store/collections';
import { useHistoryStore } from '~/shared/store/history';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { CollectionNameSheet, COLLECTION_RENAME_SHEET } from '~/widgets/CollectionNameSheet';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { RecipePhoto } from '~/widgets/RecipePhoto';
import { RecipeCard } from '~/widgets/RecipeCard';
import { SortableList } from '~/widgets/SortableList';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';

import { AddRecipesSheet } from './sheets/AddRecipesSheet';
import { CoverSheet } from './sheets/CoverSheet';
import styles from './styles';

const SCREEN = 'H2';
// H2 lists recipes of one collection; `book_recipe_tapped` names it as the section.
const SECTION = 'collection';
const ICON_SHARE = 0.55;
export const COLLECTION_MENU_SHEET = 'sheet_collection_menu';
export const COLLECTION_DELETE_SHEET = 'sheet_collection_delete_confirm';

// Read in handlers only; kept outside the component so render stays pure.
const now = () => Date.now();

type MenuKey = 'rename' | 'cover' | 'reorder' | 'share' | 'delete';
type Sheet = 'menu' | 'rename' | 'cover' | 'add' | 'delete' | null;

// H2 · Колекція (docs/06-interactions/H-book.md). On the device, like the rest of the book.
export const CollectionScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { theme } = useUnistyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const collection = useCollectionsStore(state => state.byId[id]);
  const book = useBook();
  const history = useHistoryStore(state => state.entries);
  // A recipe without a cover shows my newest photo of it from F7, as in H1.
  const cookedPhotos = useMemo(() => latestCookedPhotos(history), [history]);
  const showToast = useToastStore(state => state.show);
  const requireAccount = useAuthGate();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [isReordering, setIsReordering] = useState(false);

  const byId = useMemo(() => {
    const map = new Map<string, Recipe>();
    book.data?.own.forEach(item => map.set(item.recipe.id, item.recipe));
    book.data?.saved.forEach(item => map.set(item.recipe.id, item.recipe));
    return map;
  }, [book.data]);
  const inBook = useMemo(() => new Set(byId.keys()), [byId]);
  const recipes = collection
    ? visibleRecipeIds(collection, inBook).flatMap(recipeId => {
        const recipe = byId.get(recipeId);
        return recipe ? [recipe] : [];
      })
    : [];

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/book');
  };

  if (!collection) {
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-H2">
        <View style={styles.header}>
          <IconButton
            icon="back"
            accessibilityLabel={t('common.a11y.back')}
            onPress={goBack}
            testID="collection-back"
          />
        </View>
        <View style={styles.centered}>
          <EmptyState
            icon="book"
            title={t('collection.missing')}
            action={{ label: t('common.a11y.back'), onPress: goBack }}
            testID="collection-missing"
          />
        </View>
      </Screen>
    );
  }

  const cover = coverOf(collection, inBook);
  const coverRecipe = cover?.kind === 'recipe' ? byId.get(cover.recipeId) : undefined;

  const openRecipe = (recipe: Recipe, position: number) => {
    track('book_recipe_tapped', { recipe_id: recipe.id, section: SECTION, position });
    router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } });
  };

  // «Рецепт прибирається з колекції (у книзі лишається); тост «Скасувати»».
  const remove = (recipe: Recipe) => {
    const index = removeFromCollection(collection.id, recipe.id, now());
    track('collection_recipe_removed', { collection_id: collection.id, recipe_id: recipe.id });
    showToast(t('collection.removed'), {
      label: t('common.undo'),
      onPress: () => restoreToCollection(collection.id, recipe.id, index, now()),
    });
  };

  const add = (recipeIds: string[]) => {
    setSheet(null);
    addToCollection(collection.id, recipeIds, now());
    recipeIds.forEach(recipeId =>
      track('collection_recipe_added', {
        collection_id: collection.id,
        recipe_id: recipeId,
        source: 'collection',
      }),
    );
  };

  const share = () => {
    const publicRecipes = recipes.filter(recipe => recipe.visibility === 'public');
    void shareCollection({
      name: collection.name,
      collectionId: collection.id,
      recipes: publicRecipes.map(recipe => ({ title: recipe.title, recipeId: recipe.id })),
    }).then(shared => {
      if (shared) {
        track('collection_shared', {
          collection_id: collection.id,
          recipes_count: publicRecipes.length,
        });
      }
    });
  };

  const selectMenu = (key: MenuKey) => {
    if (key === 'reorder') {
      setSheet(null);
      setIsReordering(true);
      return;
    }
    if (key === 'share') {
      setSheet(null);
      // «Гостю — A4».
      requireAccount('collection_share', share);
      return;
    }
    setSheet(key);
  };

  const rename = (name: string) => {
    setSheet(null);
    renameCollection(collection.id, name, now());
    track('collection_renamed', { collection_id: collection.id });
  };

  const pickRecipeCover = (recipeId: string) => {
    setSheet(null);
    setCollectionCover(collection.id, { kind: 'recipe', recipeId }, now());
    track('collection_cover_changed', { collection_id: collection.id, media_source: 'recipe' });
  };

  const pickGalleryCover = async () => {
    setSheet(null);
    const photo = await pickPhoto('library', { isForSync: true });
    if (!photo) return;
    setCollectionCover(collection.id, { kind: 'photo', uri: photo.uri }, now());
    track('collection_cover_changed', { collection_id: collection.id, media_source: 'gallery' });
  };

  const confirmDelete = () => {
    setSheet(null);
    const count = recipes.length;
    deleteCollection(collection.id, now());
    track('collection_deleted', { collection_id: collection.id, recipes_count: count });
    if (router.canGoBack()) router.back();
    else router.replace('/book');
  };

  const reorder = (ordered: Recipe[]) => {
    // Recipes that left the book keep their place at the end.
    const hidden = collection.recipeIds.filter(recipeId => !inBook.has(recipeId));
    reorderCollection(collection.id, [...ordered.map(recipe => recipe.id), ...hidden], now());
    track('collection_reordered', { collection_id: collection.id });
  };

  const card = (recipe: Recipe, index: number) => {
    const schedule = plan([recipe]);
    const parallel = parallelTimers([recipe], schedule);
    return (
      <RecipeCard
        title={recipe.title}
        meta={format.duration(schedule.totalSec)}
        parallel={parallel > 1 ? t('book.parallel', { count: parallel }) : undefined}
        process={mainProcess(recipe)}
        coverPhoto={cardPhoto(recipe, cookedPhotos)}
        coverBlurhash={recipe.coverBlurhash}
        hasDivider={index > 0}
        onPress={() => openRecipe(recipe, index)}
        testID={`collection-recipe-${recipe.id}`}
      />
    );
  };

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-H2">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={goBack}
          testID="collection-back"
        />
        <View style={styles.spacer} />
        {isReordering ? (
          <Button
            label={t('collection.reorderDone')}
            variant="ghost"
            size="md"
            onPress={() => setIsReordering(false)}
            testID="collection-reorder-done"
          />
        ) : (
          <IconButton
            icon="more"
            accessibilityLabel={t('collection.menu.title')}
            onPress={() => setSheet('menu')}
            testID="collection-more"
          />
        )}
      </View>
      <View style={styles.title}>
        <View style={styles.cover} testID="collection-cover">
          {cover?.kind === 'photo' ? (
            <RecipePhoto path={cover.uri} accessibilityLabel={collection.name} />
          ) : coverRecipe ? (
            <RecipePhoto
              path={cardPhoto(coverRecipe, cookedPhotos)}
              isThumb
              accessibilityLabel={coverRecipe.title}
              fallback={
                <ProcessIcon
                  process={mainProcess(coverRecipe)}
                  size={theme.metrics.photoThumb * ICON_SHARE}
                />
              }
            />
          ) : null}
        </View>
        <View style={styles.titleLines}>
          <StyledText variant="titleLg" accessibilityRole="header" numberOfLines={2}>
            {collection.name}
          </StyledText>
          <StyledText variant="meta" secondary testID="collection-count">
            {t('book.count', { count: recipes.length })}
          </StyledText>
        </View>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {recipes.length === 0 && !book.isPending && (
          <EmptyState
            icon="book"
            title={t('collection.empty.title')}
            message={t('collection.empty.message')}
            action={{ label: t('collection.addRecipes'), onPress: () => setSheet('add') }}
            testID="collection-empty"
          />
        )}
        {isReordering ? (
          <SortableList
            items={recipes}
            keyOf={recipe => recipe.id}
            renderItem={(recipe, handle) => (
              <View style={styles.sortRow}>
                <View style={styles.sortCard}>{card(recipe, recipes.indexOf(recipe))}</View>
                {handle}
              </View>
            )}
            handleLabel={recipe => t('collection.dragHandle', { title: recipe.title })}
            moveUpLabel={t('editor.moveUp')}
            moveDownLabel={t('editor.moveDown')}
            onReorder={reorder}
            testID="collection-sortable"
          />
        ) : (
          recipes.map((recipe, index) => (
            <SwipeToDelete
              key={recipe.id}
              onDelete={() => remove(recipe)}
              deleteLabel={t('collection.remove')}
              testID={`collection-swipe-${recipe.id}`}
            >
              {card(recipe, index)}
            </SwipeToDelete>
          ))
        )}
      </ScrollView>
      {recipes.length > 0 && !isReordering && (
        <View style={styles.footer}>
          <Button
            label={t('collection.addRecipes')}
            variant="secondary"
            icon="plus"
            onPress={() => setSheet('add')}
            testID="collection-add"
          />
        </View>
      )}
      <MenuSheet
        code={COLLECTION_MENU_SHEET}
        isOpen={sheet === 'menu'}
        title={collection.name}
        items={[
          { key: 'rename', label: t('collection.menu.rename'), icon: 'pen' },
          { key: 'cover', label: t('collection.menu.cover'), icon: 'photo' },
          { key: 'reorder', label: t('collection.menu.reorder'), icon: 'drag' },
          { key: 'share', label: t('collection.menu.share'), icon: 'share' },
          { key: 'delete', label: t('collection.menu.delete'), icon: 'trash', isDanger: true },
        ]}
        onSelect={selectMenu}
        onDismiss={() => setSheet(null)}
        testID="collection-menu"
      />
      <CollectionNameSheet
        code={COLLECTION_RENAME_SHEET}
        isOpen={sheet === 'rename'}
        title={t('collection.menu.rename')}
        submitLabel={t('collection.renameSubmit')}
        initialName={collection.name}
        onSubmit={rename}
        onDismiss={() => setSheet(null)}
      />
      <CoverSheet
        isOpen={sheet === 'cover'}
        recipes={recipes.map(recipe => ({ id: recipe.id, title: recipe.title }))}
        onPickRecipe={pickRecipeCover}
        onPickGallery={() => void pickGalleryCover()}
        onDismiss={() => setSheet(null)}
      />
      <AddRecipesSheet
        isOpen={sheet === 'add'}
        recipes={[...byId.values()]
          .filter(recipe => !collection.recipeIds.includes(recipe.id))
          .map(recipe => ({ id: recipe.id, title: recipe.title }))}
        onAdd={add}
        onDismiss={() => setSheet(null)}
      />
      <ConfirmSheet
        code={COLLECTION_DELETE_SHEET}
        isOpen={sheet === 'delete'}
        title={t('collection.delete.title', { name: collection.name })}
        message={t('collection.delete.message')}
        confirmLabel={t('collection.menu.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onDismiss={() => setSheet(null)}
        testID="collection-delete"
      />
    </Screen>
  );
};
