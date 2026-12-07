import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { plan } from '~/domain/cooking/planner';
import { mainProcess } from '~/domain/cooking/process';
import { isTimersOnly } from '~/domain/cooking/quickTimer';
import type { CookingSession } from '~/domain/cooking/types';
import { miniPanelView } from '~/domain/cooking/view';
import type { Recipe } from '~/domain/recipe/types';
import type { FriendCooked } from '~/shared/api/comments';
import { useFriendsCooked } from '~/shared/api/queries/comments';
import { useFriends, useUnreadCount } from '~/shared/api/queries/people';
import { useBookRecipes, useDeviceRecipes, useStarterRecipes } from '~/shared/api/queries/recipes';
import { getConfig } from '~/shared/config/environment';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useNotificationsPrimer } from '~/shared/hooks/useNotificationsPrimer';
import { useNow } from '~/shared/hooks/useNow';
import { track } from '~/shared/services/analytics';
import { setMockOnline } from '~/shared/services/network';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { useNetworkStore } from '~/shared/store/network';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { Button } from '~/shared/ui/components/Button';
import { Screen } from '~/shared/ui/components/Screen';
import { AddRecipeSheet } from '~/widgets/AddRecipeSheet';
import { OfflineBanner } from '~/widgets/OfflineBanner';

import { useTodaySuggestions } from './hooks/useTodaySuggestions';
import { ActiveCookingCard } from './sections/ActiveCookingCard';
import { ContinueStrip } from './sections/ContinueStrip';
import { CookingModeBlock } from './sections/CookingModeBlock';
import { FriendsBlock } from './sections/FriendsBlock';
import { HomeHeader } from './sections/HomeHeader';
import { QuickActionsBlock } from './sections/QuickActionsBlock';
import { QuickStartBlock } from './sections/QuickStartBlock';
import { SuggestionsBlock } from './sections/SuggestionsBlock';
import { QuickTimerSheet } from './sheets/QuickTimerSheet';
import type { QuickTimerStart } from './sheets/QuickTimerSheet/types';
import styles from './styles';

const IS_DEVELOPMENT = getConfig().appEnv === 'development';
const NO_RECIPES: ReadonlySet<string> = new Set();

type DayPart = 'morning' | 'day' | 'evening' | 'night';

const dayPart = (at: number): DayPart => {
  const hour = new Date(at).getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'day';
  if (hour >= 18 && hour < 23) return 'evening';
  return 'night';
};

// B1 · Головна (docs/06-interactions/B-today.md), the shell of plan 1.8: the active cooking card,
// «Продовжити», and the «Режим готування» block for someone with nothing to go back to. The
// «Що можна зробити» for someone new, «Швидкі дії» for everyone else, the suggestions and friends.
// Offline it carries the J2 banner; development builds keep a way into the kit gallery and the network switch.
export const HomeScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const unread = useUnreadCount();
  const requireAccount = useAuthGate();
  const askBeforeTimer = useNotificationsPrimer({ isTimer: true });
  const friends = useFriends();
  const friendsCooked = useFriendsCooked();
  // «Розділ з'являється, коли є хоч один друг»; a guest's query does not run.
  const hasFriends = (friends.data ?? []).some(row => row.relation === 'friends');
  const format = useCookingFormat();
  const isOnline = useNetworkStore(state => state.isOnline);
  const active = useCookingSessionStore(selectActiveSession);
  const recentIds = useRecentRecipesStore(state => state.ids);
  const removeRecent = useRecentRecipesStore(state => state.remove);
  const device = useDeviceRecipes();
  const book = useBookRecipes();
  const starters = useStarterRecipes();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isQuickTimerOpen, setIsQuickTimerOpen] = useState(false);
  const [openedAt] = useState(Date.now);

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
        },
      ];
    });
  }, [device.data, recentIds, format]);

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
  // «Режим готування» stands in for the active card and «Продовжити» when there is neither.
  const isNewcomer = !active && cards.length === 0;
  // B1 · «Що приготувати сьогодні»; someone new does not see the section.
  const today = useTodaySuggestions(openedAt, !isNewcomer);

  // B1 · «Від друзів».
  const openFriendRecipe = (item: FriendCooked) => {
    track('home_friend_item_tapped', {
      recipe_id: item.recipeId,
      friend_id: item.friend.id,
      kind: 'recipe',
    });
    router.push({ pathname: '/recipe/[id]', params: { id: item.recipeId } });
  };

  const openFriendPhoto = (item: FriendCooked) => {
    track('home_friend_item_tapped', {
      recipe_id: item.recipeId,
      friend_id: item.friend.id,
      kind: 'photo',
    });
    router.push({
      pathname: '/recipe/[id]/photos',
      params: { id: item.recipeId, photoId: item.photoId },
    });
  };

  const openFriend = (item: FriendCooked) => {
    track('profile_opened', { target_user_id: item.friend.id, source: 'home_friends' });
    router.push({ pathname: '/user/[id]', params: { id: item.friend.id } });
  };

  const findFriends = () => {
    track('home_find_friends_tapped');
    requireAccount('search_friends', () =>
      router.push({ pathname: '/friends', params: { search: '1' } }),
    );
  };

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

  // B1 · «Що можна зробити».
  // `recipe_create_opened` fires where E1 opens (`RootSheets`).
  const openCreate = () => useRecipeCreateStore.getState().open('home');

  // «Що можна зробити» → «Не знаю, що хочу» and «Що приготувати сьогодні» → «Не знаю, що хочу».
  const openDiscover = (source: 'home_actions' | 'home_suggestions') => {
    track('discover_wizard_opened', { source });
    router.push('/discover');
  };

  const openShopping = () => {
    track('tab_selected', { tab: 'shopping', from_tab: 'today' });
    router.navigate('/shopping');
  };

  // B1 · «Що можна зробити» → «Швидкий таймер» and «Швидкі дії» → «Швидкий таймер»: F10.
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

  const startWith = (recipe: Recipe) => {
    setIsPickerOpen(false);
    router.push({ pathname: '/cook/prep/[recipeId]', params: { recipeId: recipe.id } });
  };

  return (
    <Screen hasTopInset testID="screen-B1">
      <OfflineBanner screen="B1" onPress={() => router.navigate('/book')} onTrack={track} />
      <HomeHeader
        greeting={t(`home.greeting.${dayPart(openedAt)}`)}
        date={date}
        hasUnread={unread > 0}
        onNotifications={openNotifications}
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {active && (
          <View style={styles.block}>
            <ActiveCookingSlot session={active} />
          </View>
        )}
        {cards.length > 0 && (
          <ContinueStrip cards={cards} onOpen={openContinue} onRemove={removeContinue} />
        )}
        {/* For someone new «Що можна зробити» already holds «Не знаю, що хочу». */}
        {!isNewcomer && (
          <View style={styles.block}>
            <SuggestionsBlock
              state={today.state}
              cards={today.cards}
              onOpen={today.open}
              onBookmark={today.toggleSaved}
              onDiscover={() => openDiscover('home_suggestions')}
            />
          </View>
        )}
        {isNewcomer && (
          <View style={styles.block}>
            <CookingModeBlock onSearch={openSearch} onStart={openPicker} />
          </View>
        )}
        {isNewcomer && (
          <View style={styles.block}>
            <QuickStartBlock
              onAddRecipe={openCreate}
              onDiscover={() => openDiscover('home_actions')}
              onQuickTimer={openQuickTimer}
              onShopping={openShopping}
            />
          </View>
        )}
        {!isNewcomer && (
          <View style={styles.block}>
            <QuickActionsBlock onAddRecipe={openCreate} onQuickTimer={openQuickTimer} />
          </View>
        )}
        <FriendsBlock
          hasFriends={hasFriends}
          items={friendsCooked.data ?? []}
          onRecipe={openFriendRecipe}
          onPhoto={openFriendPhoto}
          onFriend={openFriend}
          onFindFriends={findFriends}
        />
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
          </View>
        )}
      </ScrollView>
      <AddRecipeSheet
        isOpen={isPickerOpen}
        title={t('home.cookingMode.start')}
        recipes={book.data?.length ? book.data : (starters.data ?? [])}
        inSession={NO_RECIPES}
        onPick={startWith}
        onDismiss={() => setIsPickerOpen(false)}
      />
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
  const acknowledge = useCookingSessionStore(state => state.acknowledge);
  const view = miniPanelView(session, recipes, now, { defaultCall: t('cooking.ring.default') });
  const title = isTimersOnly(session)
    ? t('cooking.quickTimer.title')
    : session.recipes
        .map(item => recipes[item.recipeId]?.title ?? '')
        .filter(Boolean)
        .join(', ');

  // B1 · «Картка або «Повернутись»»: F2 on the current step.
  const open = () => {
    track('home_active_cooking_tapped', { recipe_id: session.recipes[0]?.recipeId ?? '' });
    router.navigate({ pathname: '/cook/[sessionId]', params: { sessionId: session.id } });
  };

  return (
    <ActiveCookingCard
      view={view}
      title={title}
      onOpen={open}
      onAcknowledge={stepId => acknowledge(stepId, 'home_card')}
    />
  );
};
