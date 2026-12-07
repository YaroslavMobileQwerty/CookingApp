import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { COMMENTS_PREVIEW } from '~/domain/community/comments';
import type { CommentThread } from '~/shared/api/comments';
import { useCommentCounts, useComments, useRecipePhotos } from '~/shared/api/queries/comments';
import { usePressed } from '~/shared/hooks/usePressed';
import { track } from '~/shared/services/analytics';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';
import { PersonAvatar } from '~/widgets/PersonAvatar';

import styles from './styles';
import type { RecipeCommunityProps } from './types';

const PreviewRow = ({
  thread,
  name,
  onPress,
}: {
  thread: CommentThread;
  name: string;
  onPress: () => void;
}) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isPressed });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}: ${thread.body}`}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.preview}
      testID={`community-comment-${thread.id}`}
    >
      <PersonAvatar name={name} avatarPath={thread.author.avatarPath} size="sm" />
      <View style={variantStyles.previewText}>
        <StyledText variant="bodySm" semibold numberOfLines={1}>
          {name}
        </StyledText>
        <StyledText variant="bodySm" secondary numberOfLines={2}>
          {thread.body}
        </StyledText>
      </View>
    </Pressable>
  );
};

// D1 · «Спільнота»: the newest comments, «Усі коментарі (N)», «Запитати», and the strip of
// «Приготували» photos with «Усі фото». The strip shows once there is a photo (assumption).
export const RecipeCommunity = ({ recipeId }: RecipeCommunityProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const counts = useCommentCounts(recipeId);
  const comments = useComments(recipeId, 'comment');
  const photos = useRecipePhotos(recipeId);
  const preview = (comments.data?.pages[0] ?? []).slice(0, COMMENTS_PREVIEW);
  const total = (counts.data?.comments ?? 0) + (counts.data?.questions ?? 0);
  const strip = photos.data ?? [];

  const openComments = (source: 'preview' | 'all' | 'ask') => {
    track('comments_opened', { recipe_id: recipeId, source });
    router.push({
      pathname: '/recipe/[id]/comments',
      params: source === 'ask' ? { id: recipeId, ask: '1' } : { id: recipeId },
    });
  };

  const openPhotos = (photoId?: string) => {
    track('cooked_photos_opened', { recipe_id: recipeId, source: photoId ? 'strip' : 'all' });
    router.push({
      pathname: '/recipe/[id]/photos',
      params: photoId ? { id: recipeId, photoId } : { id: recipeId },
    });
  };

  return (
    <View style={styles.section} testID="recipe-community">
      <StyledText variant="titleSm" accent accessibilityRole="header">
        {t('recipe.community.title')}
      </StyledText>
      {preview.length === 0 ? (
        <StyledText variant="bodySm" secondary testID="community-empty">
          {t('recipe.community.empty')}
        </StyledText>
      ) : (
        preview.map(thread => (
          <PreviewRow
            key={thread.id}
            thread={thread}
            name={thread.author.name || t('people.noName')}
            onPress={() => openComments('preview')}
          />
        ))
      )}
      <View style={styles.actions}>
        <Button
          label={t('recipe.community.allComments', { n: total })}
          variant="ghost"
          size="md"
          onPress={() => openComments('all')}
          testID="community-all-comments"
        />
        <Button
          label={t('recipe.community.ask')}
          variant="secondary"
          size="md"
          icon="chat"
          onPress={() => openComments('ask')}
          testID="community-ask"
        />
      </View>
      {strip.length > 0 && (
        <>
          <StyledText variant="bodySm" semibold>
            {t('recipe.community.cooked')}
          </StyledText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.strip}
            contentContainerStyle={styles.stripContent}
            testID="community-strip"
          >
            {strip.map(photo => (
              <CommunityPhoto
                key={photo.id}
                path={photo.photoPath}
                size={theme.metrics.homeCardPhoto}
                onPress={() => openPhotos(photo.id)}
                accessibilityLabel={t('cookedPhotos.a11y.photoBy', {
                  name: photo.author.name || t('people.noName'),
                })}
                testID={`community-photo-${photo.id}`}
              />
            ))}
          </ScrollView>
          <View style={styles.actions}>
            <Button
              label={t('recipe.community.allPhotos')}
              variant="ghost"
              size="md"
              onPress={() => openPhotos()}
              testID="community-all-photos"
            />
          </View>
        </>
      )}
    </View>
  );
};
