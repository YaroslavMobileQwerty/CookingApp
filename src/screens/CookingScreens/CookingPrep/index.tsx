import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { MAX_RECIPES } from '~/domain/cooking/constants';
import { plan, sharedCookware } from '~/domain/cooking/planner';
import { checklistItems, prepSteps } from '~/domain/cooking/prep';
import { processGroup } from '~/domain/cooking/process';
import { dishInk } from '~/domain/cooking/view';
import { MAX_SERVINGS, MIN_SERVINGS, scaleIngredients } from '~/domain/recipe/scale';
import type { Recipe, TrackKind } from '~/domain/recipe/types';
import { emptyFilters } from '~/domain/search/filters';
import { SUGGEST_MIN_LENGTH } from '~/domain/search/match';
import { useBookRecipes, useLoadRecipe, useRecipe } from '~/shared/api/queries/recipes';
import { useSearchResults } from '~/shared/api/queries/search';
import { SearchError } from '~/shared/api/search';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useDebounced } from '~/shared/hooks/useDebounced';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useNotificationsPrimer } from '~/shared/hooks/useNotificationsPrimer';
import { track } from '~/shared/services/analytics';
import { feedback } from '~/shared/services/haptics';
import { getNotificationsPermission } from '~/shared/services/notifications';
import { cacheRecipePhotos } from '~/shared/services/recipeMedia';
import {
  endActiveSession,
  selectActiveCooking,
  useCookingSessionStore,
} from '~/shared/store/cookingSession';
import { useNetworkStore } from '~/shared/store/network';
import { useServingsStore } from '~/shared/store/servings';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { AddRecipeSheet } from '~/widgets/AddRecipeSheet';
import type { AddRecipeEverywhere } from '~/widgets/AddRecipeSheet/types';
import { CookingConflictSheet } from '~/widgets/CookingConflictSheet';
import { PlusButton } from '~/widgets/PlusButton';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import { DishChecklist } from './sections/DishChecklist';
import type { ChecklistRow } from './sections/DishChecklist/types';
import { DishStrip } from './sections/DishStrip';
import { StepsOverview } from './sections/StepsOverview';
import styles from './styles';

// F1 · «Обидві страви займають духовку»: the cookware a home has one of, in the accusative.
const COOKWARE: Partial<
  Record<TrackKind, `cooking.prep.cookware.${'oven' | 'grill' | 'multicooker'}`>
> = {
  oven: 'cooking.prep.cookware.oven',
  grill: 'cooking.prep.cookware.grill',
  multicooker: 'cooking.prep.cookware.multicooker',
};

// F1 «Додати страву»: the search over all recipes waits for a pause in typing, as C1 does.
const SEARCH_DELAY_MS = 300;
const NO_FILTERS = emptyFilters();

// F1 · Підготовка (docs/06-interactions/F-cooking.md): the plan and the checklist before the
// start. There is no session yet: «Поїхали» creates it.
export const CookingPrepScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { guardCooking } = useLimitGates();
  const format = useCookingFormat();
  const { theme } = useUnistyles();
  const { recipeId, source } = useLocalSearchParams<{ recipeId: string; source?: string }>();
  const firstQuery = useRecipe(recipeId);
  const bookQuery = useBookRecipes();
  const servingsByRecipe = useServingsStore(state => state.byRecipe);
  const setServings = useServingsStore(state => state.setServings);
  const askBeforeCooking = useNotificationsPrimer();
  const active = useCookingSessionStore(selectActiveCooking);
  const sessionRecipes = useCookingSessionStore(state => state.recipes);
  const [isConflictOpen, setIsConflictOpen] = useState(false);
  // A new key per opening, so the conflict sheet starts on the choice, not the confirmation.
  const [conflictKey, setConflictKey] = useState(0);
  const [added, setAdded] = useState<Recipe[]>([]);
  const [removedFirst, setRemovedFirst] = useState(false);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [prepDone, setPrepDone] = useState<ReadonlySet<string>>(new Set());
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  // «Додати страву»: the book is on the device; with the network the field also searches all
  // recipes (C1 «Усі»). A recipe found there is loaded before it joins: the session itself never
  // waits for the network.
  const isOnline = useNetworkStore(state => state.isOnline);
  const showToast = useToastStore(state => state.show);
  const [pickerQuery, setPickerQuery] = useState('');
  const settledQuery = useDebounced(pickerQuery.trim(), SEARCH_DELAY_MS);
  const isQueryLongEnough = settledQuery.length >= SUGGEST_MIN_LENGTH;
  const everywhereQuery = useSearchResults(
    'all',
    settledQuery,
    NO_FILTERS,
    isPickerOpen && isQueryLongEnough && isOnline,
  );
  const loadRecipe = useLoadRecipe();
  const hasReportedOpen = useRef(false);

  const first = firstQuery.data;
  const dishes = useMemo(
    () => [...(first && !removedFirst ? [first] : []), ...added],
    [first, removedFirst, added],
  );
  const servingsOf = (recipe: Recipe) => servingsByRecipe[recipe.id] ?? recipe.servings;
  const scaled = useMemo(
    () =>
      dishes.map(recipe => ({
        ...recipe,
        ingredients: scaleIngredients(recipe, servingsByRecipe[recipe.id] ?? recipe.servings),
      })),
    [dishes, servingsByRecipe],
  );
  const schedule = useMemo(() => plan(dishes), [dishes]);
  const shared = useMemo(() => sharedCookware(dishes), [dishes]);

  useEffect(() => {
    if (!first || hasReportedOpen.current) return;
    hasReportedOpen.current = true;
    track('cooking_prep_opened', {
      recipe_id: first.id,
      source: source === 'history' ? 'history' : 'recipe',
      servings: useServingsStore.getState().byRecipe[first.id] ?? first.servings,
    });
  }, [first, source]);

  // F2 shows a step photo only from the device: the photos of every dish are checked again here
  // and the missing ones loaded (data-offline.mdc). Nothing waits for it: without the network F2
  // shows the process icon instead.
  useEffect(() => {
    if (dishes.length > 0) void cacheRecipePhotos(dishes);
  }, [dishes]);

  const close = () => {
    track('cooking_prep_closed', { recipe_id: recipeId });
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/recipe/[id]', params: { id: recipeId } });
  };

  if (firstQuery.isPending) {
    return (
      <Screen hasTopInset hasBottomInset testID="screen-F1">
        <Skeleton height={theme.metrics.listItem} testID="prep-loading" />
      </Screen>
    );
  }

  if (!first) {
    return (
      <Screen hasTopInset hasBottomInset testID="screen-F1">
        <View style={styles.centered}>
          <EmptyState
            icon="book"
            title={t('cooking.missing')}
            action={{ label: t('cooking.toHome'), onPress: () => router.replace('/') }}
            testID="prep-missing"
          />
        </View>
      </Screen>
    );
  }

  const inkOf = (id: string) => dishInk(dishes.findIndex(recipe => recipe.id === id));
  const allRows = scaled.flatMap(recipe => checklistItems(recipe));

  const addRecipe = (recipe: Recipe) => {
    setIsPickerOpen(false);
    setAdded(current => [...current, recipe]);
    track('prep_recipe_added', { recipe_id: recipe.id, recipes_count: dishes.length + 1 });
  };

  // A recipe from «Усі рецепти» joins once it is loaded; a failed load says so and keeps the sheet.
  const pickEverywhere = (id: string) => {
    const fail = () => showToast(t('cooking.prep.pickerLoadFailed'));
    loadRecipe.mutate(id, {
      onSuccess: recipe => {
        if (!recipe) {
          fail();
          return;
        }
        setPickerQuery('');
        addRecipe(recipe);
      },
      onError: fail,
    });
  };

  const everywhere: AddRecipeEverywhere = {
    hits: (everywhereQuery.data?.pages ?? []).flatMap(page =>
      page.hits.map(hit => ({ id: hit.id, title: hit.title })),
    ),
    state: !isQueryLongEnough
      ? 'idle'
      : !isOnline
        ? 'offline'
        : everywhereQuery.isError
          ? everywhereQuery.error instanceof SearchError && everywhereQuery.error.code === 'offline'
            ? 'offline'
            : 'failed'
          : everywhereQuery.isSuccess
            ? 'ready'
            : 'loading',
    pendingId: loadRecipe.isPending ? (loadRecipe.variables ?? null) : null,
    onPick: pickEverywhere,
  };

  const removeRecipe = (id: string) => {
    if (id === first.id) setRemovedFirst(true);
    else setAdded(current => current.filter(recipe => recipe.id !== id));
    setChecked(current => new Set([...current].filter(key => !key.startsWith(`${id}:`))));
    const removedSteps = new Set(
      dishes.find(recipe => recipe.id === id)?.steps.map(step => step.id),
    );
    setPrepDone(current => new Set([...current].filter(stepId => !removedSteps.has(stepId))));
    track('prep_recipe_removed', { recipe_id: id, recipes_count: dishes.length - 1 });
  };

  const changeServings = (recipe: Recipe, delta: number) => {
    const from = servingsOf(recipe);
    const to = Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, from + delta));
    if (to === from) return;
    setServings(recipe.id, to);
    track('recipe_servings_changed', { recipe_id: recipe.id, from, to });
  };

  const toggleItem = (row: ChecklistRow, isChecked: boolean) => {
    feedback('light');
    setChecked(current => {
      const next = new Set(current);
      if (isChecked) next.add(row.key);
      else next.delete(row.key);
      return next;
    });
    track('prep_item_checked', { kind: row.kind, checked: isChecked });
  };

  const checkAll = () => {
    setChecked(new Set(allRows.map(row => row.key)));
    track('prep_all_checked', { count: allRows.length });
  };

  const togglePrepStep = (stepId: string, isChecked: boolean) => {
    feedback('light');
    setPrepDone(current => {
      const next = new Set(current);
      if (isChecked) next.add(stepId);
      else next.delete(stepId);
      return next;
    });
    track('prep_step_checked', { step_id: stepId, checked: isChecked });
  };

  // F1 · «Поїхали»: A5 first if notifications were never asked about, then the session starts
  // and F2 opens on the first `todo` step.
  const startCooking = () =>
    askBeforeCooking(async () => {
      const permission = await getNotificationsPermission().catch(() => null);
      const sessionId = useCookingSessionStore.getState().start({
        recipes: dishes.map(recipe => ({ recipe, servings: servingsOf(recipe) })),
        doneStepIds: [...prepDone],
        checkedItems: checked.size,
        notificationsEnabled: permission?.status === 'granted',
      });
      router.replace({ pathname: '/cook/[sessionId]', params: { sessionId } });
    });

  // While another recipe is cooking, «Поїхали» asks first, as D1 does (decision of 06.12.2026).
  const go = () => {
    if (!active) {
      // J1 · «Ліміт готувань»: both free cookings spent — J1 first, cooking after a purchase.
      guardCooking(() => void startCooking());
      return;
    }
    track('cooking_conflict_shown', {
      recipe_id: dishes[0]?.id ?? recipeId,
      active_recipe_id: active.recipes[0]?.recipeId ?? '',
    });
    setConflictKey(key => key + 1);
    setIsConflictOpen(true);
  };

  const returnToActive = () => {
    setIsConflictOpen(false);
    track('cooking_conflict_resolved', { choice: 'return' });
    if (active) router.replace({ pathname: '/cook/[sessionId]', params: { sessionId: active.id } });
  };

  const replaceActive = () => {
    setIsConflictOpen(false);
    track('cooking_conflict_resolved', { choice: 'replace' });
    guardCooking(() => {
      endActiveSession();
      void startCooking();
    });
  };

  const rowsOf = (recipe: Recipe): ChecklistRow[] =>
    checklistItems(recipe).map(item => {
      const ingredient = recipe.ingredients.find(entry => entry.id === item.id);
      const trackItem = recipe.tracks.find(entry => entry.id === item.id);
      return {
        key: item.key,
        kind: item.kind,
        name: ingredient ? ingredient.name : (trackItem?.label ?? ''),
        quantity: ingredient ? format.quantity(ingredient) : '',
      };
    });

  const sharedText =
    shared.length === 0
      ? null
      : t(dishes.length > 2 ? 'cooking.prep.sharedCookwareMany' : 'cooking.prep.sharedCookware', {
          cookware: shared.flatMap(kind => (COOKWARE[kind] ? [t(COOKWARE[kind])] : [])).join(', '),
        });

  const preps = dishes.flatMap(recipe => prepSteps(recipe).map(step => ({ step, recipe })));
  const stepById = new Map(dishes.flatMap(recipe => recipe.steps.map(step => [step.id, step])));
  const recipeOfStep = new Map(
    dishes.flatMap(recipe => recipe.steps.map(step => [step.id, recipe.id])),
  );

  return (
    <Screen hasTopInset hasBottomInset testID="screen-F1">
      <View style={styles.header}>
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          onPress={close}
          testID="prep-close"
        />
        <View style={styles.headerTitle}>
          <StyledText variant="titleMd" accessibilityRole="header">
            {t('cooking.prep.title')}
          </StyledText>
        </View>
        <View style={styles.headerSpacer} />
      </View>
      <View style={styles.body}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <DishStrip
            dishes={dishes.map(recipe => ({
              recipeId: recipe.id,
              title: recipe.title,
              ink: inkOf(recipe.id),
            }))}
            onRemove={removeRecipe}
          />

          <View style={styles.summary}>
            <View style={styles.summaryIcon}>
              <Icon name="clock" size={theme.metrics.tabBarIcon} intent="onAccent" />
            </View>
            <View style={styles.summaryText}>
              <StyledText variant="heading" accent testID="prep-total">
                {t('cooking.prep.total', { time: format.duration(schedule.totalSec) })}
              </StyledText>
              {/* «по черзі було б …» only where it says something: two or three dishes that are
                faster together (decision of 07.12.2026). */}
              {dishes.length > 1 && (
                <StyledText variant="meta" secondary testID="prep-together">
                  {schedule.sequentialSec > schedule.totalSec
                    ? `${t('cooking.prep.together', { count: dishes.length })} · ${t('cooking.prep.sequential', { time: format.duration(schedule.sequentialSec) })}`
                    : t('cooking.prep.together', { count: dishes.length })}
                </StyledText>
              )}
            </View>
          </View>
          {sharedText && (
            <View style={styles.shared}>
              <ProcessIcon
                process={shared[0] === 'oven' ? 'oven' : 'other'}
                size={theme.metrics.control}
              />
              <View style={styles.sharedText}>
                <StyledText variant="bodySm" testID="prep-shared-cookware">
                  {sharedText}
                </StyledText>
              </View>
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <StyledText variant="titleSm" accessibilityRole="header">
                {t('cooking.prep.checklist')}
              </StyledText>
              <Button
                label={t('cooking.prep.checkAll')}
                variant="ghost"
                size="md"
                onPress={checkAll}
                testID="prep-check-all"
              />
            </View>
            {scaled.map(recipe => (
              <DishChecklist
                key={recipe.id}
                recipeId={recipe.id}
                title={recipe.title}
                ink={inkOf(recipe.id)}
                servings={servingsOf(recipe)}
                canDecrease={servingsOf(recipe) > MIN_SERVINGS}
                canIncrease={servingsOf(recipe) < MAX_SERVINGS}
                rows={rowsOf(recipe)}
                checked={checked}
                onServings={delta => changeServings(recipe, delta)}
                onToggle={toggleItem}
              />
            ))}
          </View>

          {preps.length > 0 && (
            <View style={styles.section}>
              <StyledText variant="titleSm" accessibilityRole="header">
                {t('cooking.prep.prepSteps')}
              </StyledText>
              {preps.map(({ step }) => (
                <Checkbox
                  key={step.id}
                  label={step.title}
                  isChecked={prepDone.has(step.id)}
                  onToggle={isChecked => togglePrepStep(step.id, isChecked)}
                  testID={`prep-step-${step.id}`}
                />
              ))}
            </View>
          )}

          <View style={styles.section}>
            <StyledText variant="titleSm" accessibilityRole="header">
              {t('cooking.prep.steps')}
            </StyledText>
            <StepsOverview
              steps={schedule.order.flatMap(stepId => {
                const step = stepById.get(stepId);
                const owner = recipeOfStep.get(stepId);
                if (!step || !owner) return [];
                return [
                  {
                    id: step.id,
                    title: step.title,
                    ink: inkOf(owner),
                    process: processGroup(step.process),
                    timerTag: step.durationSec
                      ? t('cooking.prep.timerTag', { time: format.duration(step.durationSec) })
                      : undefined,
                  },
                ];
              })}
            />
          </View>
        </ScrollView>
        {/* F1 · «Додати ще страву»: the «+» over the list, gone at three dishes. */}
        {dishes.length < MAX_RECIPES && (
          <View style={styles.add}>
            <PlusButton
              accessibilityLabel={t('cooking.prep.addDish')}
              onPress={() => {
                setIsPickerOpen(true);
                track('prep_recipe_picker_opened', { recipes_count: dishes.length });
              }}
              testID="prep-add-dish"
            />
          </View>
        )}
      </View>
      <View style={styles.footer}>
        <Button
          label={t('cooking.prep.go')}
          onPress={go}
          isDisabled={dishes.length === 0}
          testID="prep-go"
        />
      </View>

      <CookingConflictSheet
        key={conflictKey}
        isOpen={isConflictOpen}
        activeTitle={(active?.recipes ?? [])
          .map(item => sessionRecipes[item.recipeId]?.title ?? '')
          .filter(Boolean)
          .join(', ')}
        onReturn={returnToActive}
        onReplace={replaceActive}
        onDismiss={() => setIsConflictOpen(false)}
      />
      <AddRecipeSheet
        isOpen={isPickerOpen}
        recipes={bookQuery.data ?? []}
        inSession={new Set(dishes.map(recipe => recipe.id))}
        onPick={addRecipe}
        onDismiss={() => setIsPickerOpen(false)}
        onQueryChange={setPickerQuery}
        everywhere={everywhere}
      />
    </Screen>
  );
};
