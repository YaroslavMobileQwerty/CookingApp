import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SUPPORTED_LANGUAGES } from '~/shared/i18n/languages';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Radio } from '~/shared/ui/components/Radio';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { LanguageSheetProps } from './types';

export const LANGUAGE_SHEET = 'sheet_language';

// I5 · «Мова»: the four languages of the app, each named in itself, as radio rows like the unit
// sheet; a tap picks one and closes the sheet.
export const LanguageSheet = ({ isOpen, selected, onSelect, onDismiss }: LanguageSheetProps) => {
  const { t } = useTranslation();
  return (
    <BottomSheet code={LANGUAGE_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="language-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('settings.language')}
        </StyledText>
        <View style={styles.options} accessibilityRole="radiogroup">
          {SUPPORTED_LANGUAGES.map(language => (
            <Radio
              key={language}
              label={t(`settings.languages.${language}`)}
              isSelected={language === selected}
              onSelect={() => onSelect(language)}
              testID={`language-${language}`}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
};
