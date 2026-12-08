import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RECIPE_CATEGORIES } from '~/domain/recipe/draft';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Radio } from '~/shared/ui/components/Radio';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CategorySheetProps } from './types';

export const CATEGORY_SHEET = 'sheet_recipe_category';

// E2 «Категорія»: the dish types from the C2 filter as radio rows, like the unit sheet; a tap
// picks one and closes the sheet.
export const CategorySheet = ({ isOpen, selected, onSelect, onDismiss }: CategorySheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={CATEGORY_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="category-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.basics.category')}
        </StyledText>
        <View style={styles.options} accessibilityRole="radiogroup">
          {RECIPE_CATEGORIES.map(category => (
            <Radio
              key={category}
              label={t(`editor.basics.categories.${category}`)}
              isSelected={category === selected}
              onSelect={() => onSelect(category)}
              testID={`category-${category}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
