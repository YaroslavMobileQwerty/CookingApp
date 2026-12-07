import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { isValidCollectionName } from '~/domain/book/list';
import { COLLECTION_NAME_MAX_LENGTH } from '~/domain/book/types';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Icon } from '~/shared/ui/icons/Icon';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { CollectionPickerSheetProps } from './types';

export const COLLECTION_PICKER_SHEET = 'sheet_collection_picker';

// D1 «До колекції» (toast) and «Додати в колекцію» (menu), H1 the same on a card: a tap on a
// collection adds the recipe; «Нова колекція» creates one with a name and adds it there.
export const CollectionPickerSheet = ({
  isOpen,
  collections,
  onPick,
  onCreate,
  onDismiss,
}: CollectionPickerSheetProps) => {
  const { t } = useTranslation();
  const [isNaming, setIsNaming] = useState(false);
  const [name, setName] = useState('');
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts on the list.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setIsNaming(false);
      setName('');
    }
  }

  const isValid = isValidCollectionName(name, COLLECTION_NAME_MAX_LENGTH);
  const create = () => {
    if (isValid) onCreate(name.trim());
  };

  return (
    <BottomSheet
      code={COLLECTION_PICKER_SHEET}
      isOpen={isOpen}
      onDismiss={onDismiss}
      hasCloseButton
    >
      <View style={styles.content} testID="collection-picker">
        <StyledText variant="titleMd" accessibilityRole="header">
          {isNaming ? t('book.collections.new') : t('book.collections.addTo')}
        </StyledText>
        {isNaming ? (
          <>
            <TextInputField
              value={name}
              onChangeText={setName}
              placeholder={t('book.collections.namePlaceholder')}
              maxLength={COLLECTION_NAME_MAX_LENGTH}
              returnKeyType="done"
              onSubmitEditing={create}
              autoFocus
              testID="collection-picker-name"
            />
            <View style={styles.actions}>
              <Button
                label={t('book.collections.createAndAdd')}
                onPress={create}
                isDisabled={!isValid}
                testID="collection-picker-create"
              />
            </View>
          </>
        ) : (
          <View>
            {collections.map((item, index) => (
              <ListItem
                key={item.id}
                title={item.name}
                hasDivider={index > 0}
                onPress={() => onPick(item.id)}
                trailing={item.hasRecipe ? <Icon name="check" intent="accent" /> : undefined}
                testID={`collection-picker-${item.id}`}
              />
            ))}
            <ListItem
              title={t('book.collections.new')}
              icon="plus"
              hasDivider={collections.length > 0}
              onPress={() => setIsNaming(true)}
              testID="collection-picker-new"
            />
          </View>
        )}
      </View>
    </BottomSheet>
  );
};
