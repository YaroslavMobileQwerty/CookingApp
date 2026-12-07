import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { GroupHeaderProps } from './types';

// E3 «Додати групу»: a heading such as «для соусу»; the rows under it belong to it.
export const GroupHeader = ({ name, isFocused, onChangeName, testID }: GroupHeaderProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <TextInputField
        label={t('editor.ingredients.group')}
        placeholder={t('editor.ingredients.groupPlaceholder')}
        value={name}
        onChangeText={onChangeName}
        autoFocus={isFocused}
        testID={testID}
      />
    </View>
  );
};
