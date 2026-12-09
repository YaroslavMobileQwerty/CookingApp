import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { cookedDay, entryNotes, groupHistory, type HistoryGroup } from '~/domain/book/history';
import { mainProcess } from '~/domain/cooking/process';
import { useRecipesById } from '~/shared/api/queries/recipes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { track } from '~/shared/services/analytics';
import { removeCooking, restoreCooking } from '~/shared/services/history';
import { type HistoryEntry, useHistoryStore } from '~/shared/store/history';
import { useNotesStore } from '~/shared/store/notes';
import { useServingsStore } from '~/shared/store/servings';
import { useToastStore } from '~/shared/store/toast';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';

import { HistoryEntryItem } from './sections/HistoryEntryItem';
import type { HistoryEntryView } from './sections/HistoryEntryItem/types';
import styles from './styles';

const SCREEN = 'H3';
// H3 lists cooked recipes; `book_recipe_tapped` names it as the section.
const SECTION = 'history';

const now = () => Date.now();

// H3 · Історія готувань (docs/06-interactions/H-book.md): one entry per cooked dish, newest first,
// grouped by week and month (the board of 08.12.2026), kept on the device and synced with the server like the book (`services/history`).
export const CookingHistoryScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const entries = useHistoryStore(state => state.entries);
  const notesByRecipe = useNotesStore(state => state.byRecipe);
  const showToast = useToastStore(state => state.show);
  const [openId, setOpenId] = useState<string | null>(null);
  // The groups and «учора» count from when H3 was opened.
  const [openedAt] = useState(Date.now);

  // Built once per language: an Intl formatter is slow to build on Hermes for Android.
  const formats = useMemo(
    () => ({
      time: new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }),
      weekday: new Intl.DateTimeFormat(i18n.language, { weekday: 'long' }),
      date: new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' }),
      month: new Intl.DateTimeFormat(i18n.language, { month: 'long' }),
      monthYear: new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }),
    }),
    [i18n.language],
  );
  const recipesById = useRecipesById(entries.map(entry => entry.recipeId));

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/book');
  };

  // «Запис · Тап»: expands; a second tap folds it, and only expanding reports (assumption).
  const toggle = (entry: HistoryEntry) => {
    if (openId === entry.id) {
      setOpenId(null);
      return;
    }
    setOpenId(entry.id);
    track('history_entry_opened', { recipe_id: entry.recipeId });
  };

  // «Назва рецепта в записі»: D1.
  const openRecipe = (entry: HistoryEntry, position: number) => {
    track('book_recipe_tapped', { recipe_id: entry.recipeId, section: SECTION, position });
    router.push({ pathname: '/recipe/[id]', params: { id: entry.recipeId } });
  };

  // «Приготувати знову»: F1 with the same servings (F1 reports `cooking_prep_opened`).
  const cookAgain = (entry: HistoryEntry) => {
    useServingsStore.getState().setServings(entry.recipeId, entry.servings);
    router.push({
      pathname: '/cook/prep/[recipeId]',
      params: { recipeId: entry.recipeId, source: 'history' },
    });
  };

  // «Запис · Свайп ліворуч»: gone from the history; «Скасувати» puts it back in its place.
  const remove = (entry: HistoryEntry) => {
    const removed = removeCooking(entry.id, now());
    if (!removed) return;
    if (openId === entry.id) setOpenId(null);
    track('history_entry_deleted', { recipe_id: entry.recipeId });
    showToast(t('book.historyScreen.deleted'), {
      label: t('common.undo'),
      onPress: () => restoreCooking(removed.entry, removed.index, now()),
    });
  };

  // «учора, 19:40», «неділя, 09:15», «28 листопада, 10:30».
  const whenOf = (at: number, now: number) => {
    const day = cookedDay(at, now);
    const time = formats.time.format(new Date(at));
    const name =
      day === 'today' || day === 'yesterday'
        ? t(`book.recent.${day}` as const)
        : (day === 'week' ? formats.weekday : formats.date).format(new Date(at));
    return t('book.historyScreen.when', { day: name, time });
  };

  // «Цього тижня», «Минулого тижня», then the month, with the year when it is not this one.
  const groupTitle = (group: HistoryGroup, now: number) => {
    if (group.kind !== 'month') return t(`book.historyScreen.groups.${group.kind}` as const);
    const date = new Date(group.year, group.month, 1);
    const name = (
      group.year === new Date(now).getFullYear() ? formats.month : formats.monthYear
    ).format(date);
    return name.charAt(0).toLocaleUpperCase(i18n.language) + name.slice(1);
  };

  const viewOf = (entry: HistoryEntry, now: number): HistoryEntryView => {
    const recipe = recipesById.get(entry.recipeId);
    const notes = entryNotes(entry, entries, notesByRecipe[entry.recipeId] ?? []);
    return {
      id: entry.id,
      title: entry.title || recipe?.title || '',
      when: whenOf(entry.cookedAt, now),
      rating: entry.rating,
      thumb: entry.photo?.uri ?? recipe?.coverPhoto,
      process: recipe ? mainProcess(recipe) : 'other',
      cookedPhoto: entry.photo?.uri,
      elapsed: t('book.historyScreen.elapsed', { duration: format.duration(entry.elapsedSec) }),
      servings: t('book.historyScreen.servings', { count: entry.servings }),
      notes: notes.map(note => ({ key: `${note.at}-${note.text}`, text: note.text })),
    };
  };

  const groups = groupHistory(entries, openedAt);

  return (
    <Screen lined hasTopInset hasBottomInset testID="screen-H3">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={goBack}
          testID="history-back"
        />
        <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
          {t('book.historyScreen.title')}
        </StyledText>
      </View>
      {entries.length === 0 ? (
        <View style={styles.centered}>
          <EmptyState
            icon="clock"
            title={t('book.historyScreen.emptyTitle')}
            message={t('book.historyScreen.emptyMessage')}
            testID="history-empty"
          />
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {groups.map(group => (
            <View key={group.key} style={styles.group} testID={`history-group-${group.key}`}>
              <StyledText variant="titleSm" accessibilityRole="header">
                {groupTitle(group.group, openedAt)}
              </StyledText>
              {group.entries.map(entry => {
                const position = entries.indexOf(entry);
                return (
                  <SwipeToDelete
                    key={entry.id}
                    onDelete={() => remove(entry)}
                    deleteLabel={t('book.historyScreen.delete')}
                    isTransparent
                    testID={`history-swipe-${entry.id}`}
                  >
                    <HistoryEntryItem
                      entry={viewOf(entry, openedAt)}
                      isOpen={openId === entry.id}
                      onToggle={() => toggle(entry)}
                      onOpenRecipe={() => openRecipe(entry, position)}
                      onCookAgain={() => cookAgain(entry)}
                    />
                  </SwipeToDelete>
                );
              })}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
};
