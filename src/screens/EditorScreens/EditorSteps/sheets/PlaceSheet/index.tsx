import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { PLACE_PROCESS, STEP_PLACES } from '~/domain/recipe/draft';
import { processGroup } from '~/domain/cooking/process';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { PlaceSheetProps } from './types';

export const PLACE_SHEET = 'sheet_step_place';
const COLUMNS = 3;

// Nine places make three full rows of equal tiles.
const rows = Array.from({ length: Math.ceil(STEP_PLACES.length / COLUMNS) }, (_, index) =>
  STEP_PLACES.slice(index * COLUMNS, index * COLUMNS + COLUMNS),
);

// E4 «Де», titled «На чому готувати»: the places with their icons in three equal columns across
// the sheet. Board and bowl have no icon of their own yet and show the
// neutral one; grill and multicooker show the pan and the pot.
export const PlaceSheet = ({ isOpen, selected, labelOf, onSelect, onDismiss }: PlaceSheetProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <BottomSheet code={PLACE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="place-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.placeTitle')}
        </StyledText>
        <View style={styles.grid} accessibilityRole="radiogroup">
          {rows.map(row => (
            <View key={row.join('-')} style={styles.row}>
              {row.map(place => {
                const isSelected = place === selected;
                const variantStyles = styles.useVariants({ isSelected });
                return (
                  <Pressable
                    key={place}
                    onPress={() => onSelect(place)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={labelOf(place)}
                    style={variantStyles.place}
                    testID={`place-${place}`}
                  >
                    <ProcessIcon
                      process={processGroup(PLACE_PROCESS[place])}
                      size={theme.metrics.avatar}
                    />
                    <StyledText variant="meta" isCentered numberOfLines={2}>
                      {labelOf(place)}
                    </StyledText>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
