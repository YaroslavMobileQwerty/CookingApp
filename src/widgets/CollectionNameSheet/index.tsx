import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { isValidCollectionName } from '~/domain/book/list';
import { COLLECTION_NAME_MAX_LENGTH } from '~/domain/book/types';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { CollectionNameSheetProps } from './types';

export const COLLECTION_CREATE_SHEET = 'sheet_collection_create';
export const COLLECTION_RENAME_SHEET = 'sheet_collection_rename';

// H1 «+ Колекція», D1 «Нова колекція», H2 «Перейменувати»: a name of up to 40 characters.
export const CollectionNameSheet = ({
  code,
  isOpen,
  title,
  submitLabel,
  initialName,
  onSubmit,
  onDismiss,
}: CollectionNameSheetProps) => {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts from the given name.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setName(initialName);
  }

  const isValid = isValidCollectionName(name, COLLECTION_NAME_MAX_LENGTH);
  const submit = () => {
    if (isValid) onSubmit(name.trim());
  };

  return (
    <BottomSheet code={code} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="collection-name-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {title}
        </StyledText>
        <TextInputField
          value={name}
          onChangeText={setName}
          placeholder={t('book.collections.namePlaceholder')}
          maxLength={COLLECTION_NAME_MAX_LENGTH}
          returnKeyType="done"
          onSubmitEditing={submit}
          autoFocus
          testID="collection-name-input"
        />
        <View style={styles.actions}>
          <Button
            label={submitLabel}
            onPress={submit}
            isDisabled={!isValid}
            testID="collection-name-submit"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
