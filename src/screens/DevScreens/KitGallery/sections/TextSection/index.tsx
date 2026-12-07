import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { HAND_VARIANTS, TEXT_VARIANTS } from '~/shared/ui/components/StyledText/styles';
import type { TextVariant } from '~/shared/ui/components/StyledText/types';

import styles from './styles';

const SAMPLE_TIME = '04:59';
const TIMER_VARIANTS: readonly TextVariant[] = ['timerLg', 'timerSm'];
const SHORT_VARIANTS: readonly TextVariant[] = ['overline', 'micro', 'button', 'buttonSm', 'tag'];
const isHand = (variant: TextVariant) =>
  (HAND_VARIANTS as readonly TextVariant[]).includes(variant);

// Every typography variant with a sample of the copy it is meant for.
export const TextSection = () => {
  const { t } = useTranslation();

  const sampleFor = (variant: TextVariant) => {
    if (TIMER_VARIANTS.includes(variant)) return SAMPLE_TIME;
    if (isHand(variant)) return t('devGallery.stepTitle');
    if (SHORT_VARIANTS.includes(variant)) return t('devGallery.done');
    return t('devGallery.body');
  };

  return (
    <View style={styles.section}>
      {TEXT_VARIANTS.map(variant => (
        <View key={variant} style={styles.row}>
          <StyledText variant="micro" secondary>
            {variant}
          </StyledText>
          <StyledText variant={variant}>{sampleFor(variant)}</StyledText>
        </View>
      ))}
      <StyledText variant="body" accent>
        {t('devGallery.body')}
      </StyledText>
      <StyledText variant="body" ink="second">
        {t('devGallery.body')}
      </StyledText>
      <StyledText variant="body" ink="third">
        {t('devGallery.body')}
      </StyledText>
      <StyledText variant="body" secondary isStruckThrough>
        {t('devGallery.body')}
      </StyledText>
    </View>
  );
};
