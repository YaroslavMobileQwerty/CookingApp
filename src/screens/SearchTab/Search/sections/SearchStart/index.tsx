import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { QUICK_CATEGORIES, type QuickCategory } from '~/domain/search/filters';
import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { SearchStartProps } from './types';

// The i18n keys of the quick categories (`_two` would read as a plural form).
const CATEGORY_KEYS = {
  breakfast: 'search.categories.breakfast',
  twenty_minutes: 'search.categories.twentyMinutes',
  for_two: 'search.categories.forTwo',
} as const satisfies Record<QuickCategory, string>;

// C1 · «Початковий стан (поле порожнє)»: recent queries, quick categories and the way into C3.
export const SearchStart = ({
  recents,
  onRecent,
  onRemoveRecent,
  onClearRecents,
  onCategory,
  onDiscover,
}: SearchStartProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.root}>
      {recents.length > 0 && (
        <View style={styles.block} testID="search-recents">
          <View style={styles.head}>
            <StyledText variant="meta" secondary>
              {t('search.recentTitle')}
            </StyledText>
            <Button
              label={t('search.recentsClear')}
              variant="ghost"
              size="md"
              onPress={onClearRecents}
              testID="search-recents-clear"
            />
          </View>
          {recents.map((query, position) => (
            <View key={query} style={styles.recent}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={query}
                onPress={() => onRecent(position)}
                style={({ pressed }) => [styles.recentPress, pressed && styles.pressed]}
                testID={`search-recent-${position}`}
              >
                <Icon name="clock" size={theme.metrics.iconButtonSmGlyph} intent="secondary" />
                <StyledText variant="body" numberOfLines={1}>
                  {query}
                </StyledText>
              </Pressable>
              <IconButton
                icon="close"
                size="sm"
                accessibilityLabel={t('search.recentRemove', { query })}
                onPress={() => onRemoveRecent(position)}
                testID={`search-recent-remove-${position}`}
              />
            </View>
          ))}
        </View>
      )}
      <View style={styles.block}>
        <View style={styles.head}>
          <StyledText variant="meta" secondary>
            {t('search.categoriesTitle')}
          </StyledText>
        </View>
        <View style={styles.chips}>
          {QUICK_CATEGORIES.map(category => (
            <Chip
              key={category}
              label={t(CATEGORY_KEYS[category])}
              isSelected={false}
              onPress={() => onCategory(category)}
              testID={`search-category-${category}`}
            />
          ))}
        </View>
      </View>
      <Card
        onPress={onDiscover}
        accessibilityLabel={t('search.discoverBanner.title')}
        testID="search-discover"
      >
        <View style={styles.banner}>
          <Icon name="spark" intent="accent" />
          <View style={styles.bannerText}>
            <StyledText variant="titleSm" semibold>
              {t('search.discoverBanner.title')}
            </StyledText>
            <StyledText variant="caption" secondary>
              {t('search.discoverBanner.hint')}
            </StyledText>
          </View>
        </View>
      </Card>
    </View>
  );
};
