import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { entryNotes } from '~/domain/book/history';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { track } from '~/shared/services/analytics';
import { removeCooking, restoreCooking } from '~/shared/services/history';
import { type HistoryEntry, useHistoryStore } from '~/shared/store/history';
import { useNotesStore } from '~/shared/store/notes';
import { useServingsStore } from '~/shared/store/servings';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { RecipePhoto } from '~/widgets/RecipePhoto';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';

import styles from './styles';

const SCREEN = 'H3';
// H3 lists cooked recipes; `book_recipe_tapped` names it as the section.
const SECTION = 'history';

const now = () => Date.now();

// H3 · Історія готувань (docs/06-interactions/H-book.md): one entry per cooked dish, newest first,
// kept on the device and synced with the server like the book (`services/history`).
export const CookingHistoryScreen = () => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const format = useCookingFormat();
  const entries = useHistoryStore(state => state.entries);
  const notesByRecipe = useNotesStore(state => state.byRecipe);
  const showToast = useToastStore(state => state.show);
  const [openId, setOpenId] = useState<string | null>(null);

  // Built once per language: an Intl formatter is slow to build on Hermes for Android.
  const dateTime = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        day: 'numeric',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [i18n.language],
  );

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

  const details = (entry: HistoryEntry) => {
    const notes = entryNotes(entry, entries, notesByRecipe[entry.recipeId] ?? []);
    return (
      <View style={styles.details} testID={`history-details-${entry.id}`}>
        {entry.photo && (
          <View style={styles.photo}>
            <RecipePhoto
              path={entry.photo.uri}
              accessibilityLabel={t('book.historyScreen.photo')}
              testID={`history-photo-${entry.id}`}
            />
          </View>
        )}
        {notes.length > 0 && (
          <View style={styles.notes}>
            <StyledText variant="overline" secondary>
              {t('book.historyScreen.notes')}
            </StyledText>
            {notes.map(note => (
              <StyledText key={`${note.at}-${note.text}`} variant="note" accent>
                {note.text}
              </StyledText>
            ))}
          </View>
        )}
        <StyledText variant="bodySm">
          {t('book.historyScreen.elapsed', { duration: format.duration(entry.elapsedSec) })}
        </StyledText>
        <StyledText variant="bodySm">
          {t('book.historyScreen.servings', { count: entry.servings })}
        </StyledText>
        <Button
          label={t('book.historyScreen.cookAgain')}
          variant="secondary"
          onPress={() => cookAgain(entry)}
          testID={`history-cook-again-${entry.id}`}
        />
      </View>
    );
  };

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
          {entries.map((entry, index) => {
            const isOpen = openId === entry.id;
            const date = dateTime.format(new Date(entry.cookedAt));
            return (
              <SwipeToDelete
                key={entry.id}
                onDelete={() => remove(entry)}
                deleteLabel={t('book.historyScreen.delete')}
                testID={`history-swipe-${entry.id}`}
              >
                <View style={styles.entry}>
                  <Pressable
                    onPress={() => toggle(entry)}
                    style={styles.entryHead}
                    accessibilityRole="button"
                    accessibilityLabel={`${entry.title}, ${date}`}
                    accessibilityState={{ expanded: isOpen }}
                    testID={`history-entry-${entry.id}`}
                  >
                    <Pressable
                      onPress={() => openRecipe(entry, index)}
                      style={styles.titleLink}
                      accessibilityRole="link"
                      accessibilityLabel={entry.title}
                      testID={`history-title-${entry.id}`}
                    >
                      <StyledText variant="titleSm" numberOfLines={2}>
                        {entry.title}
                      </StyledText>
                    </Pressable>
                    <StyledText variant="meta" secondary>
                      {date}
                    </StyledText>
                  </Pressable>
                  {isOpen && details(entry)}
                </View>
              </SwipeToDelete>
            );
          })}
        </ScrollView>
      )}
    </Screen>
  );
};
