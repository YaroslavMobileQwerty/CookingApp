import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { type Language, SUPPORTED_LANGUAGES } from '~/shared/i18n/languages';
import { getConfig } from '~/shared/config/environment';
import { FormScroll } from '~/shared/ui/components/FormScroll';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';

import { ActionsSection } from './sections/ActionsSection';
import { DisplaySection } from './sections/DisplaySection';
import { FeedbackSection } from './sections/FeedbackSection';
import { FormsSection } from './sections/FormsSection';
import { IconsSection } from './sections/IconsSection';
import { KitSection } from './sections/KitSection';
import { TextSection } from './sections/TextSection';
import styles from './styles';

const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map(language => ({
  value: language,
  label: language.toUpperCase(),
}));

const SECTIONS = [
  { name: 'StyledText', Section: TextSection },
  { name: 'Actions', Section: ActionsSection },
  { name: 'Forms', Section: FormsSection },
  { name: 'Display', Section: DisplaySection },
  { name: 'Feedback', Section: FeedbackSection },
  { name: 'Icons', Section: IconsSection },
] as const;

// Development builds only (plan 0.2): the kit on a real device, to compare with the mock-ups in
// the light theme, at 130 % text size and with the longest (German) copy.
export const KitGalleryScreen = () => {
  const { t, i18n } = useTranslation();

  if (getConfig().appEnv !== 'development') {
    return <Redirect href="/" />;
  }

  const language = (SUPPORTED_LANGUAGES as readonly string[]).includes(i18n.language)
    ? (i18n.language as Language)
    : SUPPORTED_LANGUAGES[0];

  return (
    <Screen testID="screen-dev-kit">
      <FormScroll>
        <View style={styles.header}>
          <StyledText variant="titleLg" accessibilityRole="header">
            {t('devGallery.title')}
          </StyledText>
          <StyledText variant="caption" secondary>
            {t('devGallery.hint')}
          </StyledText>
          <SegmentedControl
            options={LANGUAGE_OPTIONS}
            selectedValue={language}
            onChange={value => i18n.changeLanguage(value)}
            testID="kit-language"
          />
        </View>
        {SECTIONS.map(({ name, Section }) => (
          <KitSection key={name} name={name}>
            <Section />
          </KitSection>
        ))}
      </FormScroll>
    </Screen>
  );
};
