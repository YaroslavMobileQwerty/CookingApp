import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { OwnWishProps } from './types';

// C3 · крок 2 «Свій варіант»: typing brings up the tags the recipes have; a tap on one adds it
// to «Хочеться».
export const OwnWish = ({ query, onQueryChange, suggestions, onAdd }: OwnWishProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <TextInputField
        label={t('discover.mood.own.label')}
        placeholder={t('discover.mood.own.placeholder')}
        value={query}
        onChangeText={onQueryChange}
        autoCorrect={false}
        returnKeyType="done"
        testID="discover-own-field"
      />
      {suggestions !== null &&
        (suggestions.length > 0 ? (
          <View style={styles.chips} testID="discover-own-suggestions">
            {suggestions.map(item => (
              <Chip
                key={item.key}
                label={item.label}
                isSelected={false}
                onPress={() => onAdd(item.key)}
                testID={`discover-own-${item.key}`}
              />
            ))}
          </View>
        ) : (
          <StyledText variant="meta" secondary testID="discover-own-none">
            {t('discover.mood.own.none')}
          </StyledText>
        ))}
    </View>
  );
};
