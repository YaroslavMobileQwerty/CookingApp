import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CAPTION_MAX } from '~/domain/community/comments';
import { FEATURES } from '~/shared/config/features';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { CookedPhotoSheetProps } from './types';

// Not named in docs/06 (unconfirmed): the sheet of F7 · «Сфотографувати страву».
export const COOKED_PHOTO_SHEET = 'sheet_cooked_photo';

// F7 · «Сфотографувати страву»: «Камера / Галерея» → caption → «Показати всім / Лише для себе».
// Without the community the photo only goes to the history: one button, «Зберегти».
export const CookedPhotoSheet = ({
  isOpen,
  hasPhoto,
  onPickSource,
  onSubmit,
  onDismiss,
}: CookedPhotoSheetProps) => {
  const { t } = useTranslation();
  const [caption, setCaption] = useState('');

  const submit = (isPublic: boolean) => onSubmit({ caption: caption.trim(), isPublic });

  return (
    <BottomSheet code={COOKED_PHOTO_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="cooked-photo-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('cooking.photo.title')}
        </StyledText>
        {hasPhoto ? (
          <>
            <TextInputField
              value={caption}
              onChangeText={setCaption}
              placeholder={t('cooking.photo.caption')}
              maxLength={CAPTION_MAX}
              returnKeyType="done"
              testID="photo-caption"
            />
            {FEATURES.community ? (
              <View style={styles.actions}>
                <Button
                  label={t('cooking.photo.public')}
                  icon="globe"
                  onPress={() => submit(true)}
                  testID="photo-public"
                />
                <Button
                  label={t('cooking.photo.private')}
                  variant="secondary"
                  icon="lock"
                  onPress={() => submit(false)}
                  testID="photo-private"
                />
              </View>
            ) : (
              <Button
                label={t('cooking.photo.save')}
                onPress={() => submit(false)}
                testID="photo-save"
              />
            )}
          </>
        ) : (
          <View style={styles.actions}>
            <Button
              label={t('cooking.photo.camera')}
              icon="camera"
              onPress={() => onPickSource('camera')}
              testID="photo-camera"
            />
            <Button
              label={t('cooking.photo.library')}
              variant="secondary"
              icon="photo"
              onPress={() => onPickSource('library')}
              testID="photo-library"
            />
          </View>
        )}
      </View>
    </BottomSheet>
  );
};
