import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StepNumber } from '~/shared/ui/components/StepNumber';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Tag } from '~/shared/ui/components/Tag';

import styles from './styles';

// Component names are code identifiers, not copy.
const LABEL = {
  button: 'Button',
  iconButton: 'IconButton',
  chip: 'Chip',
  tagStep: 'Tag · StepNumber',
} as const;
const STEP_NUMBERS = ['1', '2', '12'];
const noop = () => {};

// Button, IconButton, Chip, Tag, StepNumber in every variant and state.
export const ActionsSection = () => {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<Record<string, boolean>>({ quick: true, noDairy: true });

  const toggle = (key: string) => () =>
    setSelected(current => ({ ...current, [key]: !current[key] }));

  return (
    <View style={styles.section}>
      <StyledText variant="micro" secondary>
        {LABEL.button}
      </StyledText>
      <Button label={t('devGallery.done')} onPress={noop} />
      <Button label={t('devGallery.done')} ink="second" onPress={noop} />
      <Button label={t('devGallery.done')} ink="third" onPress={noop} />
      <Button label={t('devGallery.addToShopping')} variant="secondary" onPress={noop} />
      <Button label={t('devGallery.startTimer')} icon="timer" size="md" onPress={noop} />
      <Button label={t('devGallery.later')} variant="ghost" size="md" onPress={noop} />
      <Button label={t('devGallery.deleteRecipe')} variant="danger" onPress={noop} />
      <Button label={t('devGallery.done')} isDisabled onPress={noop} />
      <Button label={t('devGallery.done')} isLoading onPress={noop} />

      <StyledText variant="micro" secondary>
        {LABEL.iconButton}
      </StyledText>
      <View style={styles.row}>
        <IconButton icon="close" accessibilityLabel={t('common.a11y.close')} onPress={noop} />
        <IconButton
          icon="close"
          accessibilityLabel={t('common.a11y.close')}
          isDisabled
          onPress={noop}
        />
      </View>

      <StyledText variant="micro" secondary>
        {LABEL.chip}
      </StyledText>
      <View style={styles.row}>
        <Chip
          label={t('devGallery.quick')}
          isSelected={selected.quick === true}
          onPress={toggle('quick')}
        />
        <Chip
          label={t('devGallery.vegetarian')}
          isSelected={selected.vegetarian === true}
          onPress={toggle('vegetarian')}
        />
        <Chip
          label={t('devGallery.noDairy')}
          tone="ink"
          isSelected={selected.noDairy === true}
          onPress={toggle('noDairy')}
        />
        <Chip label={t('devGallery.vegetarian')} isSelected={false} isDisabled onPress={noop} />
        <Chip variant="dashed" label={t('devGallery.eggs')} />
      </View>

      <StyledText variant="micro" secondary>
        {LABEL.tagStep}
      </StyledText>
      <View style={styles.row}>
        <Tag label={t('devGallery.minutes')} />
        <Tag label={t('devGallery.minutes')} ink="second" />
        <Tag label={t('devGallery.minutes')} ink="third" />
        <Tag label={t('devGallery.saved')} tone="success" />
        {STEP_NUMBERS.map(value => (
          <StepNumber key={value} value={value} />
        ))}
      </View>
    </View>
  );
};
