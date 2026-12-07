import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CoverSheetProps } from './types';

export const COVER_SHEET = 'sheet_collection_cover';

// H2 «Змінити обкладинку»: one of the collection's recipes, or a photo from the gallery.
export const CoverSheet = ({
  isOpen,
  recipes,
  onPickRecipe,
  onPickGallery,
  onDismiss,
}: CoverSheetProps) => {
  const { t } = useTranslation();

  return (
    <BottomSheet code={COVER_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="cover-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('collection.cover.title')}
        </StyledText>
        <View>
          {recipes.map((recipe, index) => (
            <ListItem
              key={recipe.id}
              title={recipe.title}
              icon="book"
              hasDivider={index > 0}
              onPress={() => onPickRecipe(recipe.id)}
              testID={`cover-recipe-${recipe.id}`}
            />
          ))}
          <ListItem
            title={t('editor.photo.library')}
            icon="photo"
            hasDivider={recipes.length > 0}
            onPress={onPickGallery}
            testID="cover-gallery"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
