import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Button } from '~/shared/ui/components/Button';
import { Card } from '~/shared/ui/components/Card';
import { StyledText } from '~/shared/ui/components/StyledText';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { FriendsBlockProps } from './types';

// B1 · «Від друзів»: what friends cooked and showed, newest first. The photo opens D4 on it, the
// friend opens I2, the recipe title opens D1. Without friends (or for a guest) a hint card leads
// to the people search instead.
export const FriendsBlock = ({
  hasFriends,
  items,
  onRecipe,
  onPhoto,
  onFriend,
  onFindFriends,
}: FriendsBlockProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();

  return (
    <View style={styles.section} testID="home-friends">
      <View style={styles.title}>
        <StyledText variant="titleSm" accessibilityRole="header">
          {t('home.friends.title')}
        </StyledText>
      </View>
      {!hasFriends ? (
        <View style={styles.block}>
          <Card testID="home-friends-hint">
            <View style={styles.hint}>
              <StyledText variant="body">{t('home.friends.hint')}</StyledText>
              <Button
                label={t('home.friends.find')}
                variant="secondary"
                size="md"
                icon="people"
                onPress={onFindFriends}
                testID="home-find-friends"
              />
            </View>
          </Card>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.block}>
          <StyledText variant="bodySm" secondary testID="home-friends-empty">
            {t('home.friends.empty')}
          </StyledText>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.strip}
        >
          {items.map(item => {
            const name = item.friend.name || t('people.noName');
            return (
              <View key={item.photoId} style={styles.card} testID={`home-friend-${item.photoId}`}>
                <CommunityPhoto
                  path={item.photoPath}
                  size={theme.metrics.homeCard}
                  onPress={() => onPhoto(item)}
                  accessibilityLabel={t('cookedPhotos.a11y.photoBy', { name })}
                  testID={`home-friend-photo-${item.photoId}`}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  onPress={() => onFriend(item)}
                  style={({ pressed }) => [styles.friend, pressed && styles.pressed]}
                  testID={`home-friend-name-${item.photoId}`}
                >
                  <PersonAvatar name={name} avatarPath={item.friend.avatarPath} size="sm" />
                  <View style={styles.friendName}>
                    <StyledText variant="micro" secondary numberOfLines={1}>
                      {name}
                    </StyledText>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.recipeTitle}
                  onPress={() => onRecipe(item)}
                  style={({ pressed }) => [styles.recipe, pressed && styles.pressed]}
                  testID={`home-friend-recipe-${item.photoId}`}
                >
                  <StyledText variant="bodySm" semibold numberOfLines={2}>
                    {item.recipeTitle}
                  </StyledText>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};
