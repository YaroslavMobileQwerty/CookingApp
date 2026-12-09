import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';
import Svg, { Path } from 'react-native-svg';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { BookTabsProps } from './types';

// The hand-drawn stroke under the chosen tab, stretched to its width.
const UNDERLINE_PATH = 'M1 4C10 1 26 5 39 2';
const UNDERLINE_VIEWBOX = '0 0 40 6';

// H1 «Закладки» (variant В, 08.12.2026): «Усі / Мої / Збережені / Переписані / Чернетки» written
// by hand, the chosen one blue and underlined, and «+ Колекція» last. The row scrolls sideways,
// so the longest translation still fits.
export const BookTabs = ({ sections, selected, onSelect, onCreateCollection }: BookTabsProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      contentContainerStyle={styles.content}
      testID="book-tabs"
    >
      {sections.map(section => {
        const isSelected = section.value === selected;
        return (
          <Pressable
            key={section.value}
            accessibilityRole="tab"
            accessibilityLabel={section.label}
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(section.value)}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            testID={`book-section-${section.value}`}
          >
            <StyledText
              variant={isSelected ? 'noteLg' : 'note'}
              accent={isSelected}
              secondary={!isSelected}
              numberOfLines={1}
            >
              {section.label}
            </StyledText>
            {isSelected && (
              <View style={styles.underline}>
                <Svg
                  width="100%"
                  height={theme.metrics.bookTabUnderline}
                  viewBox={UNDERLINE_VIEWBOX}
                  preserveAspectRatio="none"
                  fill="none"
                  stroke={theme.colors.border.accent}
                  strokeWidth={theme.metrics.bookTabUnderlineStroke}
                  strokeLinecap="round"
                  accessible={false}
                >
                  <Path d={UNDERLINE_PATH} />
                </Svg>
              </View>
            )}
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('book.collections.new')}
        hitSlop={theme.hitSlop.md}
        onPress={onCreateCollection}
        style={({ pressed }) => [styles.create, pressed && styles.pressed]}
        testID="book-collection-create"
      >
        <Icon name="plus" size={theme.metrics.iconButtonSmGlyph} intent="accent" />
        <StyledText variant="note" accent numberOfLines={1}>
          {t('book.collections.createShort')}
        </StyledText>
      </Pressable>
    </ScrollView>
  );
};
