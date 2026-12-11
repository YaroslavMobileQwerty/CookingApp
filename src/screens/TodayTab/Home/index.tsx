import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { cardPhoto, latestCookedPhotos } from '~/domain/book/history';
import { plan } from '~/domain/cooking/planner';
import { mainProcess } from '~/domain/cooking/process';
import { ADJUST_STEP_SEC } from '~/domain/cooking/constants';
import { isTimersOnly } from '~/domain/cooking/quickTimer';
import type { CookingSession } from '~/domain/cooking/types';
import { miniPanelView } from '~/domain/cooking/view';
import type { Recipe } from '~/domain/recipe/types';
import { isDevMember } from '~/shared/api/devMember';
import { useUnreadCount } from '~/shared/api/queries/people';
import { useBookRecipes, useDeviceRecipes, useStarterRecipes } from '~/shared/api/queries/recipes';
import { getConfig } from '~/shared/config/environment';
import { FEATURES } from '~/shared/config/features';
import { useAlarmSurface } from '~/shared/hooks/useAlarmSurface';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useNotificationsPrimer } from '~/shared/hooks/useNotificationsPrimer';
import { useNow } from '~/shared/hooks/useNow';
import { track } from '~/shared/services/analytics';
import { setMockOnline } from '~/shared/services/network';
import { useAuthStore } from '~/shared/store/auth';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { useHistoryStore } from '~/shared/store/history';
import { useNetworkStore } from '~/shared/store/network';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { Button } from '~/shared/ui/components/Button';
import { Screen } from '~/shared/ui/components/Screen';
import { AddRecipeSheet } from '~/widgets/AddRecipeSheet';
import { DiscoverBanner } from '~/widgets/DiscoverBanner';
import { FiltersSheet } from '~/widgets/FiltersSheet';
import { OfflineBanner } from '~/widgets/OfflineBanner';
import { TimerDetailSheet } from '~/widgets/TimerDetailSheet';

import { useRecipePicker } from './hooks/useRecipePicker';
import { useTodaySuggestions } from './hooks/useTodaySuggestions';
import { useVisitedAt } from './hooks/useVisitedAt';
import { ActiveCookingCard } from './sections/ActiveCookingCard';
import { ContinueStrip } from './sections/ContinueStrip';
import { HomeHeader } from './sections/HomeHeader';
import { QuickActionsBlock } from './sections/QuickActionsBlock';
import { StartCookingBlock } from './sections/StartCookingBlock';
import { SuggestionsBlock } from './sections/SuggestionsBlock';
import { QuickTimerSheet } from './sheets/QuickTimerSheet';
import type { QuickTimerStart } from './sheets/QuickTimerSheet/types';
import styles from './styles';

const IS_DEVELOPMENT = getConfig().appEnv === 'development';
const NO_RECIPES: ReadonlySet<string> = new Set();
const NO_RECIPE_LIST: readonly Recipe[] = [];

type DayPart = 'morning' | 'day' | 'evening' | 'night';

const dayPart = (at: number): DayPart => {
  const hour = new Date(at).getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'day';
  if (hour >= 18 && hour < 23) return 'evening';
  return 'night';
};

// B1 · Головна (docs/06-interactions/B-today.md; the approved board of 08.12.2026, plan 5.8 item 2).
// Top to bottom: «Готуєш зараз» while a session runs, «Почати готування», the «Не знаю, що хочу»
// banner, «Швидкий таймер» and «Додати рецепт», the recipes for the time of day, «Продовжити».
// Offline it carries the J2 banner; development builds keep a way into the kit gallery and the network switch.
export const HomeScreen = () => {
  const { t, i18n } = useTranslation();
  // F4: a ringing timer sounds here too; «Готуєш зараз» can silence it.
  useAlarmSurface('home');
  const router = useRouter();
  const unread = useUnreadCount();
  const askBeforeTimer = useNotificationsPrimer({ isTimer: true });
  const format = useCookingFormat();
  const isOnline = useNetworkStore(state => state.isOnline);
  // Development only. The switch lives in storage: read again when the account changes.
  const account = useAuthStore(state => state.user);
  const isMockProfile = account !== null && isDevMember();
  const active = useCookingSessionStore(selectActiveSession);
  const recentIds = useRecentRecipesStore(state => state.ids);
  const removeRecent = useRecentRecipesStore(state => state.remove);
  const history = useHistoryStore(state => state.entries);
  const cookedPhotos = useMemo(() => latestCookedPhotos(history), [history]);
  const device = useDeviceRecipes();
  const book = useBookRecipes();
  const starters = useStarterRecipes();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isQuickTimerOpen, setIsQuickTimerOpen] = useState(false);
  const openedAt = useVisitedAt();

  const cards = useMemo(() => {
    const byId = new Map((device.data ?? []).map(recipe => [recipe.id, recipe]));
    return recentIds.flatMap(id => {
      const recipe = byId.get(id);
      if (!recipe) return [];
      return [
        {
          recipeId: recipe.id,
          title: recipe.title,
          meta: format.duration(plan([recipe]).totalSec),
          process: mainProcess(recipe),
          // A recipe without a cover shows my latest photo of it from F7, as D1 does.
          coverPhoto: cardPhoto(recipe, cookedPhotos),
        },
      ];
    });
  }, [device.data, recentIds, format, cookedPhotos]);

  // Built once per language and day: an Intl formatter is slow to build on Hermes for Android.
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date(openedAt)),
    [i18n.language, openedAt],
  );
  // B1 · «Що приготувати сьогодні», for everyone.
  const today = useTodaySuggestions(openedAt, true);

  const openNotifications = () => {
    track('notifications_opened', { source: 'home', unread_count: unread });
    router.push('/notifications');
  };

  const openContinue = (recipeId: string, position: number) => {
    track('home_continue_tapped', { recipe_id: recipeId, position, kind: 'recipe' });
    router.push({ pathname: '/recipe/[id]', params: { id: recipeId } });
  };

  const removeContinue = (recipeId: string) => {
    removeRecent(recipeId);
    track('home_continue_removed', { recipe_id: recipeId, kind: 'recipe' });
  };

  const openSearch = () => {
    track('home_cooking_search_tapped');
    router.navigate({ pathname: '/search', params: { focus: '1' } });
  };

  const openPicker = () => {
    track('home_cooking_start_tapped');
    setIsPickerOpen(true);
  };

  // B1 · «Додати рецепт».
  // `recipe_create_opened` fires where E1 opens (`RootSheets`).
  const openCreate = () => useRecipeCreateStore.getState().open('home');

  // B1 · банер «Не знаю, що хочу»: C3.
  const openDiscover = () => {
    track('discover_wizard_opened', { source: 'home_banner' });
    router.push('/discover');
  };

  // B1 · «Швидкий таймер»: F10.
  const openQuickTimer = () => {
    track('quick_timer_opened', { source: 'home' });
    setIsQuickTimerOpen(true);
  };

  // F10 · «Запустити»: the timer joins the block; without a session it starts a timers-only one.
  const startQuickTimer = (timer: QuickTimerStart) => {
    setIsQuickTimerOpen(false);
    // A5 before the first timer (A-entry.md, A5; owner decision 07.12.2026): without notifications
    // a quick timer cannot ring while the app is in the background.
    void askBeforeTimer(() => useCookingSessionStore.getState().startQuickTimer(timer));
  };

  // B1 · a recipe from «Обрати рецепт»: the sheet steps aside for D1, keeping what was typed and
  // the filters, and is open again on the way back. Not when cooking started from there.
  const returnToPicker = useRef<{ hadSession: boolean } | null>(null);
  const stepAsideForRecipe = () => {
    returnToPicker.current = {
      hadSession: selectActiveSession(useCookingSessionStore.getState()) !== null,
    };
    setIsPickerOpen(false);
  };
  useFocusEffect(
    useCallback(() => {
      const away = returnToPicker.current;
      if (!away) return;
      returnToPicker.current = null;
      const hasSession = selectActiveSession(useCookingSessionStore.getState()) !== null;
      if (!away.hadSession && hasSession) return;
      setIsPickerOpen(true);
    }, []),
  );

  const picker = useRecipePicker({
    isOpen: isPickerOpen,
    book: book.data ?? NO_RECIPE_LIST,
    starters: starters.data ?? NO_RECIPE_LIST,
    today,
    onClose: stepAsideForRecipe,
  });
  const closePicker = () => {
    setIsPickerOpen(false);
    picker.reset();
  };

  return (
    <Screen hasTopInset testID="screen-B1">
      <OfflineBanner screen="B1" onPress={() => router.navigate('/book')} onTrack={track} />
      <HomeHeader
        greeting={t(`home.greeting.${dayPart(openedAt)}`)}
        date={date}
        hasUnread={unread > 0}
        onNotifications={FEATURES.community ? openNotifications : undefined}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {active && (
          <View style={styles.block}>
            <ActiveCookingSlot session={active} />
          </View>
        )}
        <View style={styles.block}>
          <StartCookingBlock onPick={openPicker} onSearch={openSearch} />
        </View>
        <View style={styles.block}>
          <DiscoverBanner onPress={openDiscover} isCompact testID="home-discover" />
        </View>
        <View style={styles.block}>
          <QuickActionsBlock onAddRecipe={openCreate} onQuickTimer={openQuickTimer} />
        </View>
        {today.state !== 'hidden' && (
          <View style={styles.block}>
            <SuggestionsBlock
              state={today.state}
              meal={today.meal}
              cards={today.cards}
              onOpen={today.open}
              onBookmark={today.toggleSaved}
            />
          </View>
        )}
        {cards.length > 0 && (
          <ContinueStrip cards={cards} onOpen={openContinue} onRemove={removeContinue} />
        )}
        {IS_DEVELOPMENT && (
          <View style={styles.dev}>
            <Button
              label={t('devGallery.open')}
              variant="secondary"
              onPress={() => router.push('/dev/kit')}
              testID="open-kit-gallery"
            />
            <Button
              label={isOnline ? t('devGallery.goOffline') : t('devGallery.goOnline')}
              variant="ghost"
              onPress={() => setMockOnline(!isOnline)}
              testID="dev-toggle-network"
            />
            <Button
              label={isMockProfile ? t('devGallery.mockProfileOff') : t('devGallery.mockProfileOn')}
              variant="ghost"
              onPress={() => void useAuthStore.getState().setMockProfile(!isMockProfile)}
              testID="dev-toggle-mock-profile"
            />
          </View>
        )}
      </ScrollView>
      {/* B1 · кнопка фільтрів: the picker steps aside while C2 is open and comes back as it was,
          with the filters applied or not. Two sheets stacked lost the picker under C2. */}
      <AddRecipeSheet
        isOpen={isPickerOpen && !picker.filtersSheet.isOpen}
        title={t('home.startCooking.pick')}
        inSession={NO_RECIPES}
        onDismiss={closePicker}
        {...picker.sheet}
      />
      <FiltersSheet {...picker.filtersSheet} />
      <QuickTimerSheet
        isOpen={isQuickTimerOpen}
        onProcessSelect={process => track('quick_timer_process_selected', { process })}
        onPresetTap={sec => track('quick_timer_preset_tapped', { duration_sec: sec })}
        onStart={startQuickTimer}
        onDismiss={() => setIsQuickTimerOpen(false)}
      />
    </Screen>
  );
};

// The clock ticks only while a session runs.
const ActiveCookingSlot = ({ session }: { session: CookingSession }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const now = useNow();
  const recipes = useCookingSessionStore(state => state.recipes);
  const store = useCookingSessionStore.getState;
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const view = miniPanelView(session, recipes, now, { defaultCall: t('cooking.ring.default') });
  const isTimersSession = isTimersOnly(session);
  const title = isTimersSession
    ? t('cooking.quickTimer.title')
    : session.recipes
        .map(item => recipes[item.recipeId]?.title ?? '')
        .filter(Boolean)
        .join(', ');
  // B1 · one quick timer and nothing else: the card opens its details, «Готово раніше» ends it.
  const single = isTimersSession && view.moreCount === 0 ? view.timer : undefined;

  // B1 · «Картка або «Повернутись»»: F2 on the current step; with one quick timer, F3.
  const open = () => {
    track('home_active_cooking_tapped', { recipe_id: session.recipes[0]?.recipeId ?? '' });
    if (single) setIsDetailOpen(true);
    else router.navigate({ pathname: '/cook/[sessionId]', params: { sessionId: session.id } });
  };

  const closeDetail = () => setIsDetailOpen(false);

  return (
    <>
      <ActiveCookingCard
        view={view}
        title={title}
        onOpen={open}
        onAcknowledge={stepId => store().acknowledge(stepId, 'home_card')}
        onFinishEarly={single ? () => store().finishEarly(single.stepId) : undefined}
      />
      {single && (
        <TimerDetailSheet
          isOpen={isDetailOpen}
          timer={single}
          stepText=""
          ingredientLabels={[]}
          notes={[]}
          onMinus={() => store().adjust(single.stepId, -ADJUST_STEP_SEC)}
          onPlus={() => store().adjust(single.stepId, ADJUST_STEP_SEC)}
          onFinishEarly={() => {
            store().finishEarly(single.stepId);
            closeDetail();
          }}
          onAcknowledge={() => {
            store().acknowledge(single.stepId, 'detail');
            closeDetail();
          }}
          onExtend={() => {
            store().extend(single.stepId);
            closeDetail();
          }}
          onDismiss={closeDetail}
        />
      )}
    </>
  );
};
