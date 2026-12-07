import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DEPARTMENTS } from '~/domain/shopping/departments';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Radio } from '~/shared/ui/components/Radio';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { DepartmentSheetProps } from './types';

export const DEPARTMENT_SHEET = 'sheet_shopping_department';

// G3 · «Відділ»: the shop department; the choice is remembered for this product.
export const DepartmentSheet = ({
  isOpen,
  selected,
  onSelect,
  onDismiss,
}: DepartmentSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={DEPARTMENT_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="department-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('shopping.item.department')}
        </StyledText>
        <View style={styles.options} accessibilityRole="radiogroup">
          {DEPARTMENTS.map(department => (
            <Radio
              key={department}
              label={t(`shopping.departments.${department}`)}
              isSelected={department === selected}
              onSelect={() => onSelect(department)}
              testID={`department-${department}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
