import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { AddRecipeSheetProps } from './types';

export const ADD_RECIPE_SHEET = 'sheet_add_recipe';

// `sheet_add_recipe`: recipes from the book already on the device, so no network is needed. F1
// «Додати ще страву» adds one more dish; B1 «Почати готування» opens F1 with the one picked. A
// recipe already in the session is shown with a check and is not pressable.
export const AddRecipeSheet = ({
  isOpen,
  title,
  recipes,
  inSession,
  onPick,
  onDismiss,
}: AddRecipeSheetProps) => {
  const { t } = useTranslation();
  const others = recipes.filter(recipe => !inSession.has(recipe.id));

  return (
    <BottomSheet code={ADD_RECIPE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="add-recipe-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {title ?? t('cooking.prep.pickerTitle')}
        </StyledText>
        {others.length === 0 && (
          <StyledText variant="body" secondary>
            {t('cooking.prep.pickerEmpty')}
          </StyledText>
        )}
        <View>
          {recipes.map((recipe, index) => {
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
