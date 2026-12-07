import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { AddRecipesSheetProps } from './types';

export const ADD_RECIPES_SHEET = 'sheet_collection_add_recipes';

// H2 «Додати рецепти»: the book's recipes with ticks; «Додати N» adds the ticked ones.
export const AddRecipesSheet = ({ isOpen, recipes, onAdd, onDismiss }: AddRecipesSheetProps) => {
  const { t } = useTranslation();
  const [checked, setChecked] = useState<string[]>([]);
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts with nothing ticked.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setChecked([]);
  }

  const toggle = (id: string, isChecked: boolean) =>
    setChecked(current => (isChecked ? [...current, id] : current.filter(item => item !== id)));

  return (
    <BottomSheet code={ADD_RECIPES_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="add-recipes-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('collection.add.title')}
        </StyledText>
        {recipes.length === 0 ? (
          <StyledText variant="body" secondary>
            {t('collection.add.empty')}
          </StyledText>
        ) : (
          <View style={styles.list}>
            {recipes.map(recipe => (
              <Checkbox
                key={recipe.id}
                label={recipe.title}
                isChecked={checked.includes(recipe.id)}
                onToggle={isChecked => toggle(recipe.id, isChecked)}
                testID={`add-recipe-check-${recipe.id}`}
              />
            ))}
          </View>
        )}
        <Button
          label={t('collection.add.submit', { count: checked.length })}
          onPress={() => onAdd(checked)}
          isDisabled={checked.length === 0}
          testID="add-recipes-submit"
        />
      </View>
    </BottomSheet>
  );
};
