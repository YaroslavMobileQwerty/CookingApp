import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ProductStripProps } from './types';

// E6 · products from C5, each with «×» that takes it out of the request.
export const ProductStrip = ({ products, onRemove }: ProductStripProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.strip} testID="generate-products">
      {products.map(product => (
        <View key={product.key} style={styles.product}>
          <StyledText variant="body" numberOfLines={1}>
            {product.name}
          </StyledText>
          <IconButton
            icon="close"
            size="sm"
            accessibilityLabel={t('generate.removeProduct', { name: product.name })}
            onPress={() => onRemove(product.key)}
            testID={`generate-product-remove-${product.key}`}
          />
        </View>
      ))}
    </View>
  );
};
