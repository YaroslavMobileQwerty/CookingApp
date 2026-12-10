import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { matchesQuery, recipeItem } from '~/domain/book/list';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { AddRecipeSheetProps } from './types';

export const ADD_RECIPE_SHEET = 'sheet_add_recipe';

// `sheet_add_recipe`: recipes from the book already on the device, so no network is needed. F1
// «Додати ще страву» adds one more dish; B1 «Почати готування» opens F1 with the one picked. A
// recipe already in the session is shown with a check and is not pressable. The field on top
// narrows the list by title and ingredients; the list scrolls inside the sheet.
export const AddRecipeSheet = ({
  isOpen,
  title,
  recipes,
  inSession,
  onPick,
  onDismiss,
  onQueryChange,
  everywhere,
}: AddRecipeSheetProps) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const others = recipes.filter(recipe => !inSession.has(recipe.id));
  const shown = recipes.filter(recipe => matchesQuery(recipeItem(recipe, 0), query));
  // A recipe that is in the book already stands among the book's rows.
  const inBook = new Set(recipes.map(recipe => recipe.id));
  const found = (everywhere?.hits ?? []).filter(hit => !inBook.has(hit.id));
  const isSearchingEverywhere = everywhere !== undefined && everywhere.state !== 'idle';

  const changeQuery = (next: string) => {
    setQuery(next);
    onQueryChange?.(next);
  };

  const dismiss = () => {
    changeQuery('');
    onDismiss();
  };

  const everywhereNote = (): string | null => {
    if (!everywhere) return null;
    if (everywhere.state === 'loading') return t('cooking.prep.pickerSearching');
    if (everywhere.state === 'offline') return t('cooking.prep.pickerOffline');
    if (everywhere.state === 'failed') return t('cooking.prep.pickerSearchFailed');
    if (everywhere.state === 'ready' && found.length === 0) {
      return t('cooking.prep.pickerEverywhereNone');
    }
    return null;
  };
  const note = everywhereNote();

  return (
    <BottomSheet
      code={ADD_RECIPE_SHEET}
      isOpen={isOpen}
      onDismiss={dismiss}
      hasCloseButton
      isScrollable
    >
      <View style={styles.content} testID="add-recipe-sheet">
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header">
            {title ?? t('cooking.prep.pickerTitle')}
          </StyledText>
        </View>
        {(recipes.length > 0 || everywhere) && (
          <TextInputField
            value={query}
            onChangeText={changeQuery}
            placeholder={t('cooking.prep.pickerSearch')}
            icon="search"
            returnKeyType="search"
            autoCorrect={false}
            testID="add-recipe-search"
          />
        )}
        {others.length === 0 && !isSearchingEverywhere && (
          <StyledText variant="body" secondary>
            {t('cooking.prep.pickerEmpty')}
          </StyledText>
        )}
        {others.length > 0 && shown.length === 0 && (
          <StyledText variant="body" secondary>
            {t('cooking.prep.pickerNothingFound')}
          </StyledText>
        )}
        <View>
          {shown.map((recipe, index) => {
            const isIn = inSession.has(recipe.id);
            return (
              <ListItem
                key={recipe.id}
                title={recipe.title}
                subtitle={isIn ? t('cooking.prep.inSession') : undefined}
                icon={isIn ? 'check' : undefined}
                onPress={isIn ? undefined : () => onPick(recipe)}
                hasDivider={index > 0}
                testID={`add-recipe-${recipe.id}`}
              />
            );
          })}
        </View>
        {isSearchingEverywhere && (
          <View style={styles.everywhere} testID="add-recipe-everywhere">
            <StyledText variant="caption" secondary accessibilityRole="header">
              {t('cooking.prep.pickerEverywhere')}
            </StyledText>
            {note && (
              <StyledText variant="body" secondary testID="add-recipe-everywhere-note">
                {note}
              </StyledText>
            )}
            <View>
              {found.map((hit, index) => {
                const isIn = inSession.has(hit.id);
                const isPending = everywhere.pendingId === hit.id;
                const subtitle = isIn
                  ? t('cooking.prep.inSession')
                  : isPending
                    ? t('cooking.prep.pickerLoading')
                    : undefined;
                return (
                  <ListItem
                    key={hit.id}
                    title={hit.title}
                    subtitle={subtitle}
                    icon={isIn ? 'check' : undefined}
                    onPress={
                      isIn || everywhere.pendingId !== null
                        ? undefined
                        : () => everywhere.onPick(hit.id)
                    }
                    hasDivider={index > 0}
                    testID={`add-recipe-everywhere-${hit.id}`}
                  />
                );
              })}
            </View>
          </View>
        )}
      </View>
    </BottomSheet>
  );
};
