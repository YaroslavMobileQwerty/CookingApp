import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RECIPE_CATEGORIES } from '~/domain/recipe/draft';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { CategorySheetProps } from './types';

export const CATEGORY_SHEET = 'sheet_recipe_category';

// E2 «Категорія»: the dish types from the C2 filter; a tap picks one and closes the sheet.
export const CategorySheet = ({ isOpen, selected, onSelect, onDismiss }: CategorySheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={CATEGORY_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="category-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.basics.category')}
        </StyledText>
        <View>
          {RECIPE_CATEGORIES.map((category, index) => (
            <ListItem
              key={category}
              title={t(`editor.basics.categories.${category}`)}
              hasDivider={index > 0}
              onPress={() => onSelect(category)}
              trailing={category === selected ? <Icon name="check" intent="accent" /> : undefined}
              testID={`category-${category}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
