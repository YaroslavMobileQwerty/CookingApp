import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { canTranslate } from '~/domain/ai/translate';
import { plan } from '~/domain/cooking/planner';
import { mainProcess } from '~/domain/cooking/process';
import { isServerId } from '~/domain/moderation/reports';
import { recipeCookedPhotos } from '~/domain/book/history';
import { dishInk } from '~/domain/cooking/view';
import { targetKey } from '~/domain/notebook/applyEdits';
import { rewrittenView } from '~/domain/notebook/view';
import { recipeToDraft } from '~/domain/recipe/draft';
import { photoCredits } from '~/domain/recipe/media';
import { MAX_SERVINGS, MIN_SERVINGS, scaleIngredients } from '~/domain/recipe/scale';
import { translateRecipe } from '~/domain/recipe/translation';
import type { Ingredient, Recipe, RecipeLocale } from '~/domain/recipe/types';
import { AiError } from '~/shared/api/ai';
import { useTranslateRecipe } from '~/shared/api/mutations/translateRecipe';
import { useRecipe } from '~/shared/api/queries/recipes';
import { BASE_AUTHOR_ID } from '~/shared/api/recipeRows';
import { getRecipe } from '~/shared/api/recipes';
import { FEATURES } from '~/shared/config/features';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useOpenDraft } from '~/shared/hooks/useOpenDraft';
import { track } from '~/shared/services/analytics';
import {
  addToCollection,
  createCollection,
  deleteOwnRecipe,
  saveRecipe,
  setRecipeVisibility,
  unsaveRecipe,
} from '~/shared/services/book';
import { feedback } from '~/shared/services/haptics';
import { isSubscriberNow } from '~/shared/services/purchases';
import { shareRecipe } from '~/shared/services/share';
import { addRecipe } from '~/shared/services/shopping';
import { sortedCollections, useCollectionsStore } from '~/shared/store/collections';
import {
  endActiveSession,
  selectActiveCooking,
  useCookingSessionStore,
} from '~/shared/store/cookingSession';
import { useDraftsStore } from '~/shared/store/drafts';
import { useGenerateStore } from '~/shared/store/generate';
import { useHistoryStore } from '~/shared/store/history';
import { checkedToday, useHomeChecksStore } from '~/shared/store/homeChecks';
import { useNotebookStore } from '~/shared/store/notebook';
import { type CookingNote, useNotesStore } from '~/shared/store/notes';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useReportStore } from '~/shared/store/report';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServingsStore } from '~/shared/store/servings';
import { useToastStore } from '~/shared/store/toast';
import { translationKey, useTranslationsStore } from '~/shared/store/translations';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { CollectionPickerSheet } from '~/widgets/CollectionPickerSheet';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { CookingConflictSheet } from '~/widgets/CookingConflictSheet';
import { CookingNoteSheet } from '~/widgets/CookingNoteSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import type { MenuItem } from '~/widgets/MenuSheet/types';

import { RecipeCover } from './sections/RecipeCover';
import type { CoverPage } from './sections/RecipeCover/types';
import { RecipeIngredients } from './sections/RecipeIngredients';
import { RecipeNotes } from './sections/RecipeNotes';
import { RecipeCommunity } from './sections/RecipeCommunity';
import { RecipeSource } from './sections/RecipeSource';
import { RecipeSteps } from './sections/RecipeSteps';
import { RecipeTitle } from './sections/RecipeTitle';
import styles from './styles';

const SCREEN = 'D1';

// D1 · a rewritten recipe: a row I replaced or added is in my handwriting, over the print.
const isHandwrittenRow = (
  id: string,
  replaced: ReadonlyMap<string, unknown> | undefined,
  added: ReadonlySet<string> | undefined,
): boolean => Boolean(replaced?.has(id) || added?.has(id));
const LOAD_FAILED = 'load_failed';
export const RECIPE_MENU_SHEET = 'sheet_recipe_menu';
export const RECIPE_DELETE_SHEET = 'sheet_recipe_delete_confirm';

type MenuKey =
  | 'start'
  | 'shopping'
  | 'notebook'
  | 'share'
  | 'collection'
  | 'edit'
  | 'visibility'
  | 'delete'
  | 'report';
type PickerSource = 'recipe_toast' | 'recipe_menu';

// D1 · Сторінка рецепта (docs/06-interactions/D-recipe.md): servings, ingredients with «є вдома»,
// the short list of steps, «Почати готувати», the bookmark, the «⋯» menu, «Дописати своє» (E8) and,
// for a rewritten recipe, my edits in handwriting over the original, and the cart for the shopping
// list, «Перекласти» for a user's recipe in another language, and «Поскаржитись» (I6) on someone
// else's recipe. A recipe on the server also shows «Спільнота»: comments and cooked photos.
export const RecipeScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const { theme } = useUnistyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useRecipe(id);
  const servingsByRecipe = useServingsStore(state => state.byRecipe);
  const setServings = useServingsStore(state => state.setServings);
  const homeDay = useHomeChecksStore(state => state.day);
  const homeByRecipe = useHomeChecksStore(state => state.byRecipe);
  const toggleHome = useHomeChecksStore(state => state.toggle);
  const active = useCookingSessionStore(selectActiveCooking);
  const sessionRecipes = useCookingSessionStore(state => state.recipes);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [isConflictOpen, setIsConflictOpen] = useState(false);
  // A new key per opening, so the conflict sheet starts on the choice, not the confirmation.
  const [conflictKey, setConflictKey] = useState(0);
  // «є вдома» marks belong to the day the page was opened.
  const [openedAt] = useState(Date.now);
  const reported = useRef<string | null>(null);
  const own = useOwnRecipesStore(state => (id ? state.byId[id] : undefined));
  const notebook = useNotebookStore(state => (id ? state.byRecipe[id] : undefined));
  const isSaved = useSavedRecipesStore(state => (id ? state.byId[id] !== undefined : false));
  const collectionsById = useCollectionsStore(state => state.byId);
  const showToast = useToastStore(state => state.show);
  const openDraft = useOpenDraft();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [pickerSource, setPickerSource] = useState<PickerSource | null>(null);
  const [isOriginalShown, setIsOriginalShown] = useState(false);
  const appLocale = i18n.language as RecipeLocale;
  const translateMutation = useTranslateRecipe();
  const { guardBook, guardShopping, openPaywall } = useLimitGates();
  const [isTranslationHidden, setIsTranslationHidden] = useState(false);
  // D1 · «Шапка» and «Мої нотатки»: my photos from F7 and my cooking notes, on this device.
  const historyEntries = useHistoryStore(state => state.entries);
  const notesByRecipe = useNotesStore(state => state.byRecipe);
  const addNote = useNotesStore(state => state.addNote);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const dates = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' }),
    [i18n.language],
  );

  // A rewritten recipe can show the original instead of my edits («Показати оригінал»).
  const fetched = query.data;
  // D1 «Перекласти»: a user's recipe in another language than the app's. A saved translation is
  // shown at once; «Показати оригінал» brings back the author's words.
  const canBeTranslated = Boolean(
    fetched && !notebook && canTranslate(fetched, appLocale, fetched.authorId === BASE_AUTHOR_ID),
  );
  const translation = useTranslationsStore(state =>
    fetched ? state.byKey[translationKey(fetched.id, appLocale)] : undefined,
  );
  const isTranslated = canBeTranslated && Boolean(translation) && !isTranslationHidden;
  const page = useMemo(
    () =>
      fetched && translation && isTranslated ? translateRecipe(fetched, translation) : fetched,
    [fetched, translation, isTranslated],
  );
  const recipe = page && notebook && isOriginalShown ? notebook.snapshot : page;
  const edits = useMemo(
    () =>
      page && notebook && !isOriginalShown
        ? rewrittenView(notebook.snapshot, page, notebook.notes)
        : null,
    [page, notebook, isOriginalShown],
  );
  const servings = page ? (servingsByRecipe[page.id] ?? page.servings) : 0;
  const ingredients = useMemo(
    () => (recipe ? scaleIngredients(recipe, servings) : []),
    [recipe, servings],
  );
  const totalSec = useMemo(() => (recipe ? plan([recipe]).totalSec : 0), [recipe]);
  const originalScale = useMemo(
    () => (notebook ? scaleIngredients(notebook.snapshot, servings) : []),
    [notebook, servings],
  );

  // B1 · «Продовжити»: the page counts as opened once the recipe is on screen.
  const recipeId = page?.id;
  useEffect(() => {
    if (recipeId) useRecentRecipesStore.getState().open(recipeId);
  }, [recipeId]);

  // J · «Екран або блок не завантажився» and D1 «Рецепт недоступний»: reported once per state.
  const state = query.isError ? 'error' : query.isSuccess && !recipe ? 'unavailable' : null;
  useEffect(() => {
    if (!state || reported.current === state) return;
    reported.current = state;
    if (state === 'error') track('error_shown', { screen: SCREEN, error_code: LOAD_FAILED });
    else track('recipe_unavailable_shown', { recipe_id: id, reason: 'not_found' });
  }, [state, id]);

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  // D1 «Дописати своє» (the pen in the header, or the menu): E8 for this recipe; my rewritten
  // recipe opens there with my edits.
  const openNotebook = (source: 'header' | 'recipe_menu') => {
    if (!page) return;
    track('notebook_opened', { recipe_id: page.id, source });
    router.push({ pathname: '/recipe/[id]/notebook', params: { id: page.id } });
  };

  // D1 «Редагувати» (the menu, or the pen on my own recipe): E2 with this recipe, so it changes in
  // place instead of turning into a copy; an edit already under way goes on where it stopped.
  const openEditor = () => {
    if (!page) return;
    const draft =
      useDraftsStore.getState().byId[page.id] ??
      recipeToDraft(page, { method: 'manual', now: Date.now() });
    useDraftsStore.getState().save(draft);
    track('recipe_edit_opened', { recipe_id: page.id });
    openDraft(draft);
  };

  // The pen: my own recipe (not a rewritten one) is edited in E2, anyone else's in E8.
  const isEditedInPlace = own !== undefined && notebook === undefined;

  // D1 «Закладка»: in «Збережені» or out of it. After saving, «До колекції» in the toast.
  const toggleSaved = () => {
    if (!page) return;
    feedback('light');
    if (isSaved) {
      unsaveRecipe(page.id, Date.now());
      track('recipe_unsaved', { recipe_id: page.id, source: 'recipe' });
      return;
    }
    const recipeId = page.id;
    // J1 · «Ліміт книги»: past it, J1 first; the recipe is saved after a purchase.
    guardBook(() => {
      saveRecipe(recipeId, Date.now());
      track('recipe_saved', { recipe_id: recipeId, source: 'recipe' });
      showToast(t('recipe.savedToast'), {
        label: t('recipe.toCollection'),
        onPress: () => setPickerSource('recipe_toast'),
      });
    });
  };

  const openMenu = () => {
    if (!page) return;
    setIsMenuOpen(true);
    track('recipe_menu_opened', { recipe_id: page.id });
  };

  const header = (
    <View style={styles.header}>
      <IconButton
        icon="back"
        accessibilityLabel={t('common.a11y.back')}
        onPress={goBack}
        testID="recipe-back"
      />
      <View style={styles.spacer} />
      {page && (
        <IconButton
          icon="pen"
          accessibilityLabel={isEditedInPlace ? t('recipe.menu.edit') : t('recipe.writeOwn')}
          onPress={isEditedInPlace ? openEditor : () => openNotebook('header')}
          testID="recipe-notebook"
        />
      )}
      {page && !own && (
        <IconButton
          icon="bookmark"
          selectedIcon="bookmarkFilled"
          accessibilityLabel={isSaved ? t('recipe.unsave') : t('recipe.save')}
          isSelected={isSaved}
          onPress={toggleSaved}
          testID="recipe-bookmark"
        />
      )}
      {page && (
        <IconButton
          icon="more"
          accessibilityLabel={t('recipe.menu.title')}
          onPress={openMenu}
          testID="recipe-more"
        />
      )}
    </View>
  );

  if (query.isPending) {
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-D1">
        {header}
        <View style={styles.loading} testID="recipe-loading">
          <Skeleton height={theme.metrics.buttonLg} />
          <Skeleton height={theme.metrics.listItem} />
          <Skeleton height={theme.metrics.listItem} />
        </View>
      </Screen>
    );
  }

  if (query.isError) {
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-D1">
        {header}
        <View style={styles.centered}>
          <ErrorState
            icon="book"
            title={t('recipe.error')}
            isRetrying={query.isFetching}
            onRetry={() => {
              track('retry_tapped', { screen: SCREEN, error_code: LOAD_FAILED });
              void query.refetch();
            }}
            testID="recipe-error"
          />
        </View>
      </Screen>
    );
  }

  if (!recipe || !page) {
    return (
      <Screen lined hasTopInset hasBottomInset testID="screen-D1">
        <View style={styles.centered}>
          <EmptyState
            icon="book"
            title={t('recipe.unavailable.title')}
            message={t('recipe.unavailable.message')}
            action={{ label: t('common.a11y.back'), onPress: goBack }}
            testID="recipe-unavailable"
          />
        </View>
      </Screen>
    );
  }

  const isCookingThis = active?.recipes.some(item => item.recipeId === page.id) ?? false;
  const activeTitle = (active?.recipes ?? [])
    .map(item => sessionRecipes[item.recipeId]?.title ?? '')
    .filter(Boolean)
    .join(', ');
  const checked = checkedToday({ day: homeDay, byRecipe: homeByRecipe }, page.id, openedAt);

  const isMine = own !== undefined;
  const isRewritten = isMine && notebook !== undefined;
  const pageId = page.id;

  // «Кошик»: the ingredients not marked «є вдома», for the chosen servings; the same products
  // merge. «Відкрити» in the toast leads to G1.
  // J1 · «Список покупок»: a second recipe in the list opens J1 without a subscription.
  const addToShopping = (source: 'recipe' | 'recipe_menu') =>
    guardShopping([recipe.id], () => addToShoppingNow(source));

  const addToShoppingNow = (source: 'recipe' | 'recipe_menu') => {
    const added = addRecipe(recipe, servings, checked, Date.now());
    if (added.count === 0) {
      showToast(t('recipe.allAtHome'));
      return;
    }
    track('shopping_items_added', {
      source,
      recipe_id: pageId,
      items_count: added.count,
    });
    showToast(t('recipe.shoppingAdded', { count: added.count }), {
      label: t('recipe.shoppingOpen'),
      onPress: () => router.navigate('/shopping'),
    });
  };

  const openPrep = () =>
    router.push({ pathname: '/cook/prep/[recipeId]', params: { recipeId: page.id } });

  const resume = (sessionId: string) =>
    router.navigate({ pathname: '/cook/[sessionId]', params: { sessionId } });

  // D1 · «Головна дія»: F1 with the chosen servings (F1 reports `cooking_prep_opened`); F2 when
  // this recipe is already cooking; the choice when another one is.
  const start = () => {
    if (!active) {
      openPrep();
      return;
    }
    if (isCookingThis) {
      track('cooking_resumed', { recipe_id: page.id, source: 'recipe' });
      resume(active.id);
      return;
    }
    track('cooking_conflict_shown', {
      recipe_id: page.id,
      active_recipe_id: active.recipes[0]?.recipeId ?? '',
    });
    setConflictKey(key => key + 1);
    setIsConflictOpen(true);
  };

  // D1 «⋯»: the main actions first, so they are a tap away from anywhere on the page.
  const menuItems: MenuItem<MenuKey>[] = [
    {
      key: 'start',
      label: isCookingThis ? t('recipe.resume') : t('recipe.start'),
      icon: 'timer',
    },
    { key: 'shopping', label: t('recipe.menu.addToShopping'), icon: 'cart' },
    ...(isMine
      ? []
      : ([
          { key: 'notebook', label: t('recipe.writeOwn'), icon: 'pen' },
        ] satisfies MenuItem<MenuKey>[])),
    {
      key: 'share',
      label: t('recipe.menu.share'),
      icon: 'share',
      isDisabled: page.visibility === 'private',
      subtitle: page.visibility === 'private' ? t('recipe.menu.privateHint') : undefined,
    },
    { key: 'collection', label: t('recipe.menu.addToCollection'), icon: 'bookmark' },
    ...(isMine
      ? ([
          ...(isRewritten
            ? []
            : [{ key: 'edit' as const, label: t('recipe.menu.edit'), icon: 'pen' as const }]),
          {
            key: 'visibility',
            label:
              page.visibility === 'public'
                ? t('recipe.menu.makePrivate')
                : t('recipe.menu.makePublic'),
            icon: page.visibility === 'public' ? 'lock' : 'globe',
          },
          { key: 'delete', label: t('recipe.menu.delete'), icon: 'trash', isDanger: true },
        ] satisfies MenuItem<MenuKey>[])
      : isServerId(pageId)
        ? ([
            { key: 'report', label: t('recipe.menu.report'), icon: 'flag' },
          ] satisfies MenuItem<MenuKey>[])
        : []),
  ];

  const changeVisibility = (visibility: Recipe['visibility']) => {
    setRecipeVisibility(pageId, visibility, Date.now());
    track('recipe_visibility_changed', { recipe_id: pageId, visibility });
  };

  const selectMenu = (key: MenuKey) => {
    setIsMenuOpen(false);
    if (key === 'start') start();
    if (key === 'shopping') addToShopping('recipe_menu');
    if (key === 'notebook') openNotebook('recipe_menu');
    if (key === 'share') {
      void shareRecipe({ title: page.title, recipeId: pageId }).then(shared => {
        if (shared) track('recipe_shared', { recipe_id: pageId, source: 'recipe_menu' });
      });
    }
    if (key === 'collection') setPickerSource('recipe_menu');
    if (key === 'edit') openEditor();
    if (key === 'visibility') {
      const previous = page.visibility;
      const next = previous === 'public' ? 'private' : 'public';
      changeVisibility(next);
      showToast(t(`recipe.visibilityToast.${next}`), {
        label: t('common.undo'),
        onPress: () => changeVisibility(previous),
      });
    }
    if (key === 'delete') setIsDeleteOpen(true);
    if (key === 'report') {
      // A base recipe has no author to block; the report still reaches the queue.
      const authorId = isServerId(page.authorId) ? page.authorId : undefined;
      track('report_opened', { target_kind: 'recipe', target_id: pageId });
      useReportStore.getState().open({ kind: 'recipe', id: pageId, userId: authorId }, () => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      });
    }
  };

  // «Повернення назад, рецепт зникає з книги; чужі переписані копії лишаються».
  const confirmDelete = () => {
    setIsDeleteOpen(false);
    deleteOwnRecipe(pageId, Date.now());
    track('recipe_deleted', { recipe_id: pageId });
    if (router.canGoBack()) router.back();
    else router.replace('/book');
  };

  // A collection holds recipes of the book: adding one that is not in it saves it too.
  const putInCollection = (collectionId: string, source: PickerSource) => {
    if (!isMine && !isSaved) {
      saveRecipe(pageId, Date.now());
      track('recipe_saved', { recipe_id: pageId, source: 'recipe' });
    }
    addToCollection(collectionId, [pageId], Date.now());
    track('collection_recipe_added', { collection_id: collectionId, recipe_id: pageId, source });
  };

  const pickCollection = (collectionId: string) => {
    const source = pickerSource;
    setPickerSource(null);
    if (source) putInCollection(collectionId, source);
  };

  const createInPicker = (name: string) => {
    const source = pickerSource;
    setPickerSource(null);
    if (!source) return;
    const collection = createCollection(name, Date.now());
    track('collection_created', { source: 'picker' });
    putInCollection(collection.id, source);
  };

  // «за рецептом …»: the original's page, or a toast when it is gone or private.
  const parentId = page.source.parentRecipeId;
  const openOriginal = async () => {
    if (!parentId) return;
    track('recipe_original_opened', { recipe_id: pageId, parent_recipe_id: parentId });
    const parent = await getRecipe(parentId, i18n.language as RecipeLocale);
    if (parent) router.push({ pathname: '/recipe/[id]', params: { id: parentId } });
    else showToast(t('recipe.originalUnavailable'));
  };

  const pressTranslate = async () => {
    if (!fetched) return;
    if (translation) {
      setIsTranslationHidden(false);
      track('recipe_translated', { recipe_id: fetched.id });
      return;
    }
    // J1 · AI-функція: a new translation needs the subscription; a saved one shows again.
    if (!isSubscriberNow()) {
      openPaywall('ai_feature', () => void pressTranslate());
      return;
    }
    try {
      const reply = await translateMutation.mutateAsync({ recipe: fetched, target: appLocale });
      useTranslationsStore.getState().save(reply.translation);
      if (reply.remaining !== undefined) useGenerateStore.getState().setRemaining(reply.remaining);
      setIsTranslationHidden(false);
      track('recipe_translated', { recipe_id: fetched.id });
    } catch (error) {
      const code = error instanceof AiError ? error.code : 'unavailable';
      if (code === 'subscription_required') {
        openPaywall('ai_feature', () => void pressTranslate());
      } else if (code === 'limit_reached') {
        track('ai_limit_reached');
        showToast(t('ai.limitReached'));
      } else {
        showToast(t('recipe.translateFailed'));
      }
    }
  };

  const showAuthorText = () => {
    setIsTranslationHidden(true);
    track('recipe_original_shown', { recipe_id: pageId });
  };

  const toggleOriginal = () => {
    const shown = !isOriginalShown;
    setIsOriginalShown(shown);
    track('notebook_original_toggled', { recipe_id: pageId, shown });
  };

  // D1 «Рукописна нотатка під інгредієнтами»: my rewritten recipe opens E8 on that note.
  const openNote = () => {
    track('notebook_opened', { recipe_id: pageId, source: 'note' });
    router.push({
      pathname: '/recipe/[id]/notebook',
      params: { id: pageId, focus: `note:${targetKey({ kind: 'title' })}` },
    });
  };

  const printed = (ingredient: Ingredient | undefined) => {
    if (!ingredient) return undefined;
    const scaled = originalScale.find(item => item.id === ingredient.id) ?? ingredient;
    return [scaled.name, format.quantity(scaled)].filter(Boolean).join(' ');
  };

  const attribution = isRewritten
    ? t('recipe.basedOn', { title: notebook.snapshot.title })
    : recipe.source.attribution;
  // D1 · «Джерело»: a photo with its own author and licence is credited apart from the text
  // (docs/02-architecture.md, «База рецептів»).
  const photoLines = photoCredits(recipe).map(credit =>
    t('recipe.source.photo', {
      credit: [credit.author, credit.license].filter(Boolean).join(', '),
    }),
  );
  const textLines =
    page.authorId === BASE_AUTHOR_ID || recipe.source.license
      ? [
          recipe.source.attribution || recipe.source.provider
            ? t('recipe.source.from', {
                name: recipe.source.attribution ?? recipe.source.provider,
              })
            : undefined,
          recipe.source.license
            ? t('recipe.source.license', { license: recipe.source.license })
            : undefined,
          recipe.source.url,
          recipe.source.modified ? t('recipe.source.modified') : undefined,
        ].filter((line): line is string => Boolean(line))
      : [];
  const sourceLines = [...textLines, ...photoLines];
  const titleNote = edits?.notes.get('title');

  const changeServings = (delta: number) => {
    const to = Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, servings + delta));
    if (to === servings) return;
    setServings(page.id, to);
    track('recipe_servings_changed', { recipe_id: page.id, from: servings, to });
  };

  const toggleIngredient = (ingredientId: string, isChecked: boolean) => {
    feedback('light');
    toggleHome(page.id, ingredientId, isChecked, openedAt);
    track('recipe_ingredient_checked', {
      recipe_id: page.id,
      ingredient_id: ingredientId,
      checked: isChecked,
    });
  };

  const toggleStep = (index: number) => {
    const isOpening = expandedIndex !== index;
    setExpandedIndex(isOpening ? index : null);
    if (isOpening) track('recipe_step_expanded', { recipe_id: page.id, step_index: index });
  };

  const returnToActive = () => {
    setIsConflictOpen(false);
    track('cooking_conflict_resolved', { choice: 'return' });
    if (active) resume(active.id);
  };

  // «Завершити й почати це»: the same end as F6; a session with every step done goes to the
  // history, then F1 opens for this recipe.
  const replaceActive = () => {
    setIsConflictOpen(false);
    track('cooking_conflict_resolved', { choice: 'replace' });
    endActiveSession();
    openPrep();
  };

  const myPhotos = recipeCookedPhotos(historyEntries, page.id);
  const coverPages: CoverPage[] = [
    ...(recipe.coverPhoto ? [{ key: 'cover', path: recipe.coverPhoto }] : []),
    ...myPhotos.map(photo => ({
      key: photo.entryId,
      path: photo.uri,
      tag: t('recipe.cover.mine', { date: dates.format(new Date(photo.cookedAt)) }),
      caption: photo.caption || undefined,
    })),
  ];
  const noteWhen = (note: CookingNote) => {
    const date = dates.format(new Date(note.at));
    return note.source
      ? t('recipe.notes.when', { date, source: t(`recipe.notes.source.${note.source}`) })
      : date;
  };
  const myNotes = [...(notesByRecipe[page.id] ?? [])]
    .sort((a, b) => b.at - a.at)
    .map(note => ({ key: `${note.at}`, text: note.text, when: noteWhen(note) }));

  const saveNote = (recipeId: string, text: string) => {
    setIsNoteOpen(false);
    addNote(recipeId, text, Date.now(), 'recipe');
    track('cooking_note_added', { recipe_id: recipeId, source: 'recipe', length: text.length });
  };

  const meta = [
    format.duration(totalSec),
    recipe.difficulty && t(`recipe.difficulty.${recipe.difficulty}`),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-D1">
      {header}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* My own recipe shows no stand-in: without a photo there is no cover at all. My photos
            from F7 follow the cover; with no cover of its own the newest of them stands first. */}
        {coverPages.length > 0 && (
          <RecipeCover
            pages={coverPages}
            title={recipe.title}
            fallback={
              isMine ? null : (
                <ProcessIcon
                  process={mainProcess(recipe)}
                  size={theme.metrics.stepIconGlyph}
                  testID="recipe-cover-placeholder"
                />
              )
            }
          />
        )}
        <RecipeTitle
          title={recipe.title}
          attribution={attribution}
          onAttributionPress={isRewritten && parentId ? () => void openOriginal() : undefined}
          originalTitle={edits?.originalTitle}
          meta={meta}
        />
        {canBeTranslated && (
          <View style={styles.translate}>
            <Button
              label={isTranslated ? t('recipe.showOriginalText') : t('recipe.translate')}
              icon="translate"
              variant="ghost"
              size="md"
              isLoading={translateMutation.isPending}
              onPress={isTranslated ? showAuthorText : () => void pressTranslate()}
              testID="recipe-translate"
            />
          </View>
        )}
        <RecipeIngredients
          servings={servings}
          canDecrease={servings > MIN_SERVINGS}
          canIncrease={servings < MAX_SERVINGS}
          rows={ingredients.map(item => ({
            id: item.id,
            name: item.name,
            quantity: format.quantity(item),
            original: printed(edits?.replacedIngredients.get(item.id)),
            isHandwritten: isHandwrittenRow(
              item.id,
              edits?.replacedIngredients,
              edits?.addedIngredients,
            ),
            note: edits?.notes.get(`ingredient:${item.id}`),
          }))}
          checked={checked}
          onServings={changeServings}
          onToggle={toggleIngredient}
          onAddToShopping={() => addToShopping('recipe')}
          struck={edits?.struckIngredients.map(item => ({
            id: item.id,
            text: printed(item) ?? item.name,
          }))}
          note={
            titleNote ? { text: titleNote, onPress: isRewritten ? openNote : undefined } : undefined
          }
        />
        {myNotes.length > 0 && <RecipeNotes notes={myNotes} onAdd={() => setIsNoteOpen(true)} />}
        <RecipeSteps
          steps={recipe.steps.map(step => ({
            id: step.id,
            title: step.title,
            text: step.text,
            timerTag: step.durationSec
              ? t('cooking.prep.timerTag', { time: format.duration(step.durationSec) })
              : undefined,
            original: (() => {
              const original = edits?.replacedSteps.get(step.id);
              return original ? original.text || original.title : undefined;
            })(),
            isHandwritten: isHandwrittenRow(step.id, edits?.replacedSteps, edits?.addedSteps),
            note: edits?.notes.get(`step:${step.id}`),
          }))}
          expandedIndex={expandedIndex}
          onToggle={toggleStep}
          struck={edits?.struckSteps.map(step => ({ id: step.id, title: step.title }))}
          originalToggle={
            isRewritten
              ? {
                  label: isOriginalShown ? t('notebook.showEdits') : t('notebook.showOriginal'),
                  onPress: toggleOriginal,
                }
              : undefined
          }
        />
        {sourceLines.length > 0 && <RecipeSource lines={sourceLines} />}
        {FEATURES.community && isServerId(page.id) && <RecipeCommunity recipeId={page.id} />}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={isCookingThis ? t('recipe.resume') : t('recipe.start')}
          onPress={start}
          testID="recipe-start"
        />
      </View>
      <MenuSheet
        code={RECIPE_MENU_SHEET}
        isOpen={isMenuOpen}
        title={page.title}
        items={menuItems}
        onSelect={selectMenu}
        onDismiss={() => setIsMenuOpen(false)}
        testID="recipe-menu"
      />
      <ConfirmSheet
        code={RECIPE_DELETE_SHEET}
        isOpen={isDeleteOpen}
        title={t('recipe.delete.title')}
        message={t('recipe.delete.message')}
        confirmLabel={t('recipe.menu.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onDismiss={() => setIsDeleteOpen(false)}
        testID="recipe-delete"
      />
      <CollectionPickerSheet
        isOpen={pickerSource !== null}
        collections={sortedCollections(collectionsById).map(collection => ({
          id: collection.id,
          name: collection.name,
          hasRecipe: collection.recipeIds.includes(pageId),
        }))}
        onPick={pickCollection}
        onCreate={createInPicker}
        onDismiss={() => setPickerSource(null)}
      />
      <CookingNoteSheet
        isOpen={isNoteOpen}
        dishes={[{ recipeId: page.id, title: page.title, ink: dishInk(0) }]}
        initialRecipeId={page.id}
        onSave={saveNote}
        onDismiss={() => setIsNoteOpen(false)}
      />
      <CookingConflictSheet
        key={conflictKey}
        isOpen={isConflictOpen}
        activeTitle={activeTitle}
        onReturn={returnToActive}
        onReplace={replaceActive}
        onDismiss={() => setIsConflictOpen(false)}
      />
    </Screen>
  );
};
