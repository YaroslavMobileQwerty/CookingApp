import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { DraftMethod } from '~/domain/recipe/draft';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import type { IconName } from '~/shared/ui/icons/glyphs';

import styles from './styles';
import type { RecipeCreateSheetProps } from './types';

export const RECIPE_CREATE_SHEET = 'sheet_recipe_create';

// «З посилання» (E5) is not in the first release (decision 06.12.2026). «З PDF» joined on
// 11.12.2026.
const METHODS: readonly { method: DraftMethod; icon: IconName }[] = [
  { method: 'manual', icon: 'pen' },
  { method: 'ai', icon: 'spark' },
  { method: 'pdf', icon: 'pdf' },
];

// E1 · Як додати (docs/06-interactions/E-create.md): the ways to add a recipe and, when there
// are drafts, «Продовжити чернетку» with their list.
export const RecipeCreateSheet = ({
  isOpen,
  drafts,
  onSelect,
  onResume,
  onDismiss,
}: RecipeCreateSheetProps) => {
  const { t } = useTranslation();
  const [isListingDrafts, setIsListingDrafts] = useState(false);

  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts from the beginning.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setIsListingDrafts(false);
  }

  return (
    <BottomSheet
      code={RECIPE_CREATE_SHEET}
      isOpen={isOpen}
      onDismiss={onDismiss}
      // Nothing closes the sheet while the server works.
      hasCloseButton
    >
      <View style={styles.content} testID="recipe-create-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {isListingDrafts ? t('editor.create.draftsTitle') : t('editor.create.title')}
        </StyledText>
        {isListingDrafts ? (
          <View>
            {drafts.map((draft, index) => (
              <ListItem
                key={draft.id}
                title={draft.title.trim() || t('editor.untitled')}
                subtitle={t(`editor.steps.${draft.step}`)}
                icon="pen"
                onPress={() => onResume(draft.id)}
                hasDivider={index > 0}
                testID={`recipe-create-draft-${draft.id}`}
              />
            ))}
          </View>
        ) : (
          <View>
            {METHODS.map(({ method, icon }, index) => (
              <ListItem
                key={method}
                title={t(`editor.create.${method}`)}
                icon={icon}
                isIconAccent
                onPress={() => onSelect(method)}
                hasDivider={index > 0}
                testID={`recipe-create-${method}`}
              />
            ))}
            {drafts.length > 0 && (
              <ListItem
                title={t('editor.create.resume')}
                subtitle={t('editor.create.draftsCount', { count: drafts.length })}
                icon="book"
                isIconAccent
                onPress={() => setIsListingDrafts(true)}
                hasDivider
                testID="recipe-create-resume"
              />
            )}
          </View>
        )}
      </View>
    </BottomSheet>
  );
};
