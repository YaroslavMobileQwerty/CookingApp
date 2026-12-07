import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Checkbox } from '~/shared/ui/components/Checkbox';
import { HandwrittenInput } from '~/shared/ui/components/HandwrittenInput';
import { Radio } from '~/shared/ui/components/Radio';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Toggle } from '~/shared/ui/components/Toggle';

import styles from './styles';

const LABEL = {
  toggle: 'Toggle · Checkbox · Radio',
  segmented: 'SegmentedControl',
  stepper: 'Stepper',
  inputs: 'TextInputField · HandwrittenInput',
} as const;
const MIN_SERVINGS = 1;
const MAX_SERVINGS = 12;

type UnitSystem = 'metric' | 'imperial';
type RecipeTab = 'steps' | 'ingredients';

// Selection controls and inputs, all live.
export const FormsSection = () => {
  const { t } = useTranslation();
  const [isOn, setIsOn] = useState(true);
  const [isChecked, setIsChecked] = useState(false);
  const [units, setUnits] = useState<UnitSystem>('metric');
  const [tab, setTab] = useState<RecipeTab>('steps');
  const [servings, setServings] = useState(2);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');

  return (
    <View style={styles.section}>
      <StyledText variant="micro" secondary>
        {LABEL.toggle}
      </StyledText>
      <View style={styles.row}>
        <Toggle isOn={isOn} onToggle={setIsOn} accessibilityLabel={t('devGallery.vibration')} />
        <Toggle
          isOn={false}
          onToggle={setIsOn}
          accessibilityLabel={t('devGallery.vibration')}
          isDisabled
        />
      </View>
      <Checkbox isChecked={isChecked} onToggle={setIsChecked} label={t('devGallery.remember')} />
      <Radio
        isSelected={units === 'metric'}
        onSelect={() => setUnits('metric')}
        label={t('devGallery.metric')}
      />
      <Radio
        isSelected={units === 'imperial'}
        onSelect={() => setUnits('imperial')}
        label={t('devGallery.imperial')}
      />

      <StyledText variant="micro" secondary>
        {LABEL.segmented}
      </StyledText>
      <SegmentedControl
        options={[
          { value: 'steps', label: t('devGallery.steps') },
          { value: 'ingredients', label: t('devGallery.ingredients') },
        ]}
        selectedValue={tab}
        onChange={setTab}
      />

      <StyledText variant="micro" secondary>
        {LABEL.stepper}
      </StyledText>
      <Stepper
        value={String(servings)}
        caption={t('devGallery.servings')}
        onDecrease={() => setServings(value => value - 1)}
        onIncrease={() => setServings(value => value + 1)}
        canDecrease={servings > MIN_SERVINGS}
        canIncrease={servings < MAX_SERVINGS}
      />

      <StyledText variant="micro" secondary>
        {LABEL.inputs}
      </StyledText>
      <TextInputField
        label={t('devGallery.recipeName')}
        placeholder={t('devGallery.recipePlaceholder')}
        value={name}
        onChangeText={setName}
        returnKeyType="next"
      />
      <TextInputField
        icon="search"
        placeholder={t('devGallery.searchPlaceholder')}
        returnKeyType="search"
      />
      <TextInputField
        label={t('devGallery.recipeName')}
        placeholder={t('devGallery.recipePlaceholder')}
        error={t('devGallery.nameRequired')}
      />
      <HandwrittenInput
        placeholder={t('devGallery.notePlaceholder')}
        value={note}
        onChangeText={setNote}
        isMultiline
      />
    </View>
  );
};
