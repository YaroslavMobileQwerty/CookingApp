import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  View,
} from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { ProgressDots } from '~/shared/ui/components/ProgressDots';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { RecipePhoto } from '~/widgets/RecipePhoto';

import styles from './styles';
import type { RecipeCoverProps } from './types';

// D1 · «Шапка»: the recipe's cover, then the photos I took of the dish on F7. With no cover of
// its own my newest photo stands first; with several the frame pages sideways under dots.
export const RecipeCover = ({ pages, title, fallback }: RecipeCoverProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const current = pages[Math.min(index, pages.length - 1)];

  const measure = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const renderPage = (page: (typeof pages)[number]) => (
    <View key={page.key} style={[styles.page, width > 0 && { width }]}>
      <RecipePhoto
        path={page.path}
        accessibilityLabel={title}
        frameStyle={styles.frame}
        fallback={fallback}
        testID={`recipe-cover-${page.key}`}
      />
      {page.tag && (
        <View style={styles.tag} testID={`recipe-cover-tag-${page.key}`}>
          <Icon name="camera" size={theme.metrics.iconButtonXsGlyph} />
          <StyledText variant="meta">{page.tag}</StyledText>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.section} onLayout={measure} testID="recipe-cover">
      {pages.length > 1 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={settle}
          testID="recipe-cover-pager"
        >
          {pages.map(renderPage)}
        </ScrollView>
      ) : (
        pages.map(renderPage)
      )}
      {(pages.length > 1 || current?.caption) && (
        <View style={styles.under}>
          {pages.length > 1 && (
            <ProgressDots
              total={pages.length}
              current={index}
              accessibilityLabel={t('recipe.cover.position', {
                current: index + 1,
                total: pages.length,
              })}
              testID="recipe-cover-dots"
            />
          )}
          {current?.caption ? (
            <View style={styles.caption}>
              <StyledText variant="note" secondary numberOfLines={2} testID="recipe-cover-caption">
                {t('recipe.cover.caption', { caption: current.caption })}
              </StyledText>
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
};
