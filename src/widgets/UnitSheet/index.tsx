import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { UNITS } from '~/domain/units/types';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Radio } from '~/shared/ui/components/Radio';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { UnitSheetProps } from './types';

export const UNIT_SHEET = 'sheet_ingredient_unit';

// E3 · «Одиниця» and E8 «Замінити» for an ingredient: г, кг, мл, л, шт, ч. л., ст. л., склянка, дрібка, до смаку.
export const UnitSheet = ({ isOpen, selected, labelOf, onSelect, onDismiss }: UnitSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={UNIT_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="unit-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.ingredients.unitTitle')}
        </StyledText>
        <View style={styles.options} accessibilityRole="radiogroup">
          {UNITS.map(unit => (
            <Radio
              key={unit}
              label={labelOf(unit)}
              isSelected={unit === selected}
              onSelect={() => onSelect(unit)}
              testID={`unit-${unit}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
