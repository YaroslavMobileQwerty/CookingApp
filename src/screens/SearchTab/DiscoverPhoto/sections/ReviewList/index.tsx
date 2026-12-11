import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { ReviewListProps } from './types';

// C4 · what the photo showed, under «Знайшли N продуктів»: a row per product with «×» on the
// right, then «Додати пропущене» with the catalogue's matches as chips.
export const ReviewList = ({
  products,
  onRemove,
  query,
  onQueryChange,
  suggestions,
  onAdd,
}: ReviewListProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  return (
    <View style={styles.root} testID="discover-photo-review">
      <View>
        {products.map((product, index) => (
          <View key={product.id} style={[styles.product, index > 0 && styles.divider]}>
            <View style={styles.name}>
              <StyledText variant="body" numberOfLines={1}>
                {product.name}
              </StyledText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('discover.photo.remove', { name: product.name })}
              hitSlop={theme.space.s4}
              onPress={() => onRemove(product.id)}
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
              testID={`discover-photo-remove-${product.id}`}
            >
              <Icon name="close" size={theme.metrics.iconButtonSmGlyph} />
            </Pressable>
          </View>
        ))}
      </View>
      <TextInputField
        value={query}
        onChangeText={onQueryChange}
        placeholder={t('discover.photo.addMissing')}
        icon="plus"
        returnKeyType="done"
        autoCorrect={false}
        testID="discover-photo-add"
      />
      {query.trim().length > 0 &&
        (suggestions.length > 0 ? (
          <View style={styles.suggestions}>
            {suggestions.map(product => (
              <Chip
                key={product.id}
                label={product.name}
                isSelected={false}
                onPress={() => onAdd(product.id)}
                testID={`discover-photo-suggestion-${product.id}`}
              />
            ))}
          </View>
        ) : (
          <StyledText variant="body" secondary testID="discover-photo-add-none">
            {t('discover.products.none')}
          </StyledText>
        ))}
    </View>
  );
};
