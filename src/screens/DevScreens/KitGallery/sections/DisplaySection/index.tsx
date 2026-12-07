import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Avatar } from '~/shared/ui/components/Avatar';
import { Badge } from '~/shared/ui/components/Badge';
import { Card } from '~/shared/ui/components/Card';
import { DottedRow } from '~/shared/ui/components/DottedRow';
import { ListItem } from '~/shared/ui/components/ListItem';
import { ProgressDots } from '~/shared/ui/components/ProgressDots';
import { RingProgress } from '~/shared/ui/components/RingProgress';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toggle } from '~/shared/ui/components/Toggle';
import { Icon } from '~/shared/ui/icons/Icon';
import type { DishInk } from '~/shared/ui/styles/intent';

import styles from './styles';

const LABEL = {
  card: 'Card',
  listItem: 'ListItem',
  dottedRow: 'DottedRow',
  ring: 'RingProgress · ProgressDots',
  avatar: 'Avatar · Badge',
} as const;
const RINGS: readonly { ink: DishInk; progress: number }[] = [
  { ink: 'first', progress: 0.25 },
  { ink: 'second', progress: 0.6 },
  { ink: 'third', progress: 0.9 },
];
const STEPS_TOTAL = 6;
const CURRENT_STEP = 2;
const BADGE_COUNTS = [3, 12];
const noop = () => {};

export const DisplaySection = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const [isNotifying, setIsNotifying] = useState(true);
  const [isBought, setIsBought] = useState(false);
  const ringThickness = (theme.metrics.timerRing - theme.metrics.timerRingInner) / 2;

  return (
    <View style={styles.section}>
      <StyledText variant="micro" secondary>
        {LABEL.card}
      </StyledText>
      <Card>
        <StyledText variant="titleSm">{t('devGallery.cardTitle')}</StyledText>
        <StyledText variant="meta" secondary>
          {t('devGallery.minutes')}
        </StyledText>
      </Card>
      <Card onPress={noop} accessibilityLabel={t('devGallery.cardTitle')}>
        <StyledText variant="body">{t('devGallery.body')}</StyledText>
      </Card>

      <StyledText variant="micro" secondary>
        {LABEL.listItem}
      </StyledText>
      <View>
        <ListItem
          title={t('devGallery.units')}
          subtitle={t('devGallery.metric')}
          icon="globe"
          onPress={noop}
        />
        <ListItem
          title={t('devGallery.notifications')}
          icon="bell"
          hasDivider
          trailing={
            <Toggle
              isOn={isNotifying}
              onToggle={setIsNotifying}
              accessibilityLabel={t('devGallery.notifications')}
            />
          }
        />
        <ListItem
          title={t('devGallery.deleteAccount')}
          icon="trash"
          isDanger
          hasDivider
          onPress={noop}
        />
      </View>

      <StyledText variant="micro" secondary>
        {LABEL.dottedRow}
      </StyledText>
      <View>
        <DottedRow name={t('devGallery.milk')} quantity={t('devGallery.milkQuantity')} />
        <DottedRow
          name={t('devGallery.spinach')}
          quantity={t('devGallery.spinachQuantity')}
          isChecked={isBought}
          onToggle={setIsBought}
        />
      </View>

      <StyledText variant="micro" secondary>
        {LABEL.ring}
      </StyledText>
      <View style={styles.row}>
        {RINGS.map(({ ink, progress }) => (
          <RingProgress
            key={ink}
            progress={progress}
            size={theme.metrics.timerRing}
            thickness={ringThickness}
            ink={ink}
          >
            <Icon name="timer" ink={ink} />
          </RingProgress>
        ))}
      </View>
      <ProgressDots
        total={STEPS_TOTAL}
        current={CURRENT_STEP}
        accessibilityLabel={t('devGallery.progress')}
      />
      <ProgressDots
        total={STEPS_TOTAL}
        current={CURRENT_STEP}
        ink="second"
        accessibilityLabel={t('devGallery.progress')}
      />

      <StyledText variant="micro" secondary>
        {LABEL.avatar}
      </StyledText>
      <View style={styles.row}>
        <Avatar name={t('devGallery.personName')} size="sm" />
        <Avatar name={t('devGallery.personName')} />
        <Avatar name={t('devGallery.personName')} size="lg" />
        {BADGE_COUNTS.map(count => (
          <Badge key={count} count={count} />
        ))}
        <Badge />
      </View>
    </View>
  );
};
