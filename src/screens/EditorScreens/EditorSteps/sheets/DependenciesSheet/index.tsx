import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DependenciesSheetProps } from './types';

export const DEPENDENCIES_SHEET = 'sheet_step_dependencies';

// E4 «Після кроку…»: the other steps; the ticked ones finish before this one.
export const DependenciesSheet = ({
  isOpen,
  options,
  selected,
  onToggle,
  onDismiss,
}: DependenciesSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={DEPENDENCIES_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="dependencies-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.after')}
        </StyledText>
        <View style={styles.options}>
          {options.map(option => (
            <Checkbox
              key={option.id}
              label={option.label}
              isChecked={selected.includes(option.id)}
              isDisabled={option.isDisabled}
              onToggle={isChecked => onToggle(option.id, isChecked)}
              testID={`dependency-${option.id}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
