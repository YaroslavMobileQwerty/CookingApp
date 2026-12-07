import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { PhotoPickSheetProps } from './types';

export const PHOTO_PICK_SHEET = 'sheet_photo_pick';

// A recipe cover (E2) or a step photo (E4): «Камера / Галерея», and for a photo already there
// «Замінити / Видалити». The crop to 4:3 is the system step after the pick.
export const PhotoPickSheet = ({
  isOpen,
  hasPhoto,
  onPick,
  onRemove,
  onDismiss,
}: PhotoPickSheetProps) => {
  const { t } = useTranslation();
  const [isReplacing, setIsReplacing] = useState(false);

  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts from the beginning.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setIsReplacing(false);
  }

  const isChoosingSource = !hasPhoto || isReplacing;

  return (
    <BottomSheet code={PHOTO_PICK_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="photo-pick-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.photo.title')}
        </StyledText>
        {isChoosingSource ? (
          <View>
            <ListItem
              title={t('editor.photo.camera')}
              icon="camera"
              onPress={() => onPick('camera')}
              testID="photo-pick-camera"
            />
            <ListItem
              title={t('editor.photo.library')}
              icon="photo"
              onPress={() => onPick('library')}
              hasDivider
              testID="photo-pick-library"
            />
          </View>
        ) : (
          <View>
            <ListItem
              title={t('editor.photo.replace')}
              icon="photo"
              onPress={() => setIsReplacing(true)}
              testID="photo-pick-replace"
            />
            <ListItem
              title={t('editor.photo.remove')}
              icon="trash"
              isDanger
              onPress={onRemove}
              hasDivider
              testID="photo-pick-remove"
            />
          </View>
        )}
      </View>
    </BottomSheet>
  );
};
