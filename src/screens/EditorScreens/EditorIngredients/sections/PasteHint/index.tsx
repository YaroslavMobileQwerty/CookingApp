import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Tag } from '~/shared/ui/components/Tag';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { PasteHintProps } from './types';

// E3 · «Маєш готовий список?»: explains pasting a whole list and opens the sheet. Sits above the
// rows, so it is seen before typing them one by one.
export const PasteHint = ({ onPaste, testID }: PasteHintProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.top}>
        <View style={styles.badge}>
          <Icon name="paste" intent="onAccent" />
        </View>
        <View style={styles.text}>
          <StyledText variant="body" semibold>
            {t('editor.ingredients.pasteHint.title')}
          </StyledText>
          <StyledText variant="caption" secondary>
            {t('editor.ingredients.pasteHint.body')}
          </StyledText>
        </View>
      </View>
      <View
        style={styles.example}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Chip variant="dashed" label={t('editor.ingredients.pasteHint.exampleLine')} />
        <Icon name="chev" intent="accent" />
        <Tag label={t('editor.ingredients.pasteHint.exampleName')} tone="soft" />
        <Tag label={t('editor.ingredients.pasteHint.exampleAmount')} tone="soft" />
        <Tag label={t('editor.ingredients.pasteHint.exampleUnit')} tone="soft" />
      </View>
      <Button
        label={t('editor.ingredients.paste')}
        icon="paste"
        variant="secondary"
        size="md"
        onPress={onPaste}
        testID={testID && `${testID}-open`}
      />
    </View>
  );
};
