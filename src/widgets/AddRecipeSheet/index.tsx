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
}: AddRecipeSheetProps) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const others = recipes.filter(recipe => !inSession.has(recipe.id));
  const shown = recipes.filter(recipe => matchesQuery(recipeItem(recipe, 0), query));

  const dismiss = () => {
    setQuery('');
    onDismiss();
  };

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
        {recipes.length > 0 && (
          <TextInputField
            value={query}
            onChangeText={setQuery}
            placeholder={t('cooking.prep.pickerSearch')}
            icon="search"
            returnKeyType="search"
            autoCorrect={false}
            testID="add-recipe-search"
          />
        )}
        {others.length === 0 && (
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
      </View>
    </BottomSheet>
  );
};
