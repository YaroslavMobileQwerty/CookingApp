import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { CAPTION_MAX } from '~/domain/community/comments';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { CommunityPhoto } from '~/widgets/CommunityPhoto';

import styles from './styles';
import type { CaptionSheetProps } from './types';

// Not named in docs/06 (unconfirmed): D4 «екран підпису» as a sheet over the grid.
export const CAPTION_SHEET = 'sheet_cooked_photo_caption';

// D4 · «Додати своє фото» → «Камера / Галерея» → the caption (up to 140 characters) and
// «Опублікувати», which shows a loader in the button until the photo is up.
export const CaptionSheet = ({
  isOpen,
  photoUri,
  isPublishing,
  onPublish,
  onDismiss,
}: CaptionSheetProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [caption, setCaption] = useState('');

  return (
    <BottomSheet code={CAPTION_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="caption-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('cookedPhotos.caption.title')}
        </StyledText>
        {photoUri && (
          <View style={styles.photo}>
            <CommunityPhoto
              uri={photoUri}
              size={theme.metrics.homeCard}
              accessibilityLabel={t('cookedPhotos.a11y.newPhoto')}
            />
          </View>
        )}
        <TextInputField
          value={caption}
          onChangeText={setCaption}
          placeholder={t('cookedPhotos.caption.placeholder')}
          maxLength={CAPTION_MAX}
          returnKeyType="done"
          testID="caption-input"
        />
        <Button
          label={t('cookedPhotos.caption.publish')}
          onPress={() => onPublish(caption.trim())}
          isLoading={isPublishing}
          testID="caption-publish"
        />
      </View>
    </BottomSheet>
  );
};
