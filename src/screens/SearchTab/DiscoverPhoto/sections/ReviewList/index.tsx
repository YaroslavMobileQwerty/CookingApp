import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Chip } from '~/shared/ui/components/Chip';
import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { ReviewListProps } from './types';

// C4 · what the photo showed: each product with «×», and «Додати пропущене» from the catalogue.
export const ReviewList = ({
  products,
  onRemove,
  query,
  onQueryChange,
  suggestions,
  onAdd,
}: ReviewListProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID="discover-photo-review">
      <View style={styles.head}>
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('discover.photo.foundTitle', { count: products.length })}
        </StyledText>
        <StyledText variant="body" secondary>
          {t('discover.photo.foundHint')}
        </StyledText>
      </View>
      <View style={styles.list}>
        {products.map(product => (
          <View key={product.id} style={styles.product}>
            <StyledText variant="body" numberOfLines={1}>
              {product.name}
            </StyledText>
            <IconButton
              icon="close"
              size="sm"
              accessibilityLabel={t('discover.photo.remove', { name: product.name })}
              onPress={() => onRemove(product.id)}
              testID={`discover-photo-remove-${product.id}`}
            />
          </View>
        ))}
      </View>
      <View style={styles.add}>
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
    </View>
  );
};
