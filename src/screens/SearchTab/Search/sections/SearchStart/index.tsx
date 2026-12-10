import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { DiscoverBanner } from '~/widgets/DiscoverBanner';
import { RecipeCard } from '~/widgets/RecipeCard';

import styles from './styles';
import type { SearchStartProps } from './types';

// C1 · «Початковий стан (поле порожнє)»: recent queries, the way into C3 and recipes for the time
// of day.
export const SearchStart = ({
  recents,
  onRecent,
  onRemoveRecent,
  onClearRecents,
  onDiscover,
  meal,
  todayItems,
  onTodayOpen,
  onTodayBookmark,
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
      <DiscoverBanner onPress={onDiscover} testID="search-discover" />
      {todayItems.length > 0 && (
        <View style={styles.block} testID="search-today">
          <View style={styles.head}>
            <StyledText variant="meta" secondary accessibilityRole="header">
              {t(`search.today.${meal}`)}
            </StyledText>
          </View>
          <View>
            {todayItems.map((item, index) => (
              <RecipeCard
                key={item.id}
                title={item.title}
                meta={item.meta}
                parallel={item.parallel}
                process={item.process}
                coverPhoto={item.coverPhoto}
                coverBlurhash={item.coverBlurhash}
                hasDivider={index > 0}
                onPress={() => onTodayOpen(item, index)}
                bookmark={
                  item.isSaved === undefined
                    ? undefined
                    : {
                        isSaved: item.isSaved,
                        accessibilityLabel: item.isSaved ? t('search.unsave') : t('search.save'),
                        onPress: () => onTodayBookmark(item),
                        testID: `search-today-bookmark-${item.id}`,
                      }
                }
                testID={`search-today-${item.id}`}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
};
