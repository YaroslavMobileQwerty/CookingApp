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

// E4 «Де»: the places with their icons. Board and bowl have no icon of their own yet and show the
// neutral one; grill and multicooker show the pan and the pot.
export const PlaceSheet = ({ isOpen, selected, labelOf, onSelect, onDismiss }: PlaceSheetProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <BottomSheet code={PLACE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="place-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.place')}
        </StyledText>
        <View style={styles.grid} accessibilityRole="radiogroup">
          {STEP_PLACES.map(place => {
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
                <StyledText variant="meta" isCentered>
                  {labelOf(place)}
                </StyledText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </BottomSheet>
  );
};
