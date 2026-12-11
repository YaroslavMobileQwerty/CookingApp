import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { CustomHit, ProductHit, ProductHitsProps } from './types';

const Name = ({ name, range }: Pick<ProductHit, 'name' | 'range'>) => {
  if (!range) {
    return (
      <StyledText variant="body" numberOfLines={1}>
        {name}
      </StyledText>
    );
  }
  const [start, end] = range;
  return (
    <StyledText variant="body" numberOfLines={1}>
      {name.slice(0, start)}
      <StyledText variant="body" bold accent>
        {name.slice(start, end)}
      </StyledText>
      {name.slice(end)}
    </StyledText>
  );
};

interface HitRowProps {
  hit: ProductHit;
  hasDivider: boolean;
  onPick: (hit: ProductHit) => void;
  testID?: string;
}

const HitRow = ({ hit, hasDivider, onPick, testID }: HitRowProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const variantStyles = styles.useVariants({ hasDivider, isAdded: hit.isAdded });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(
        hit.isAdded ? 'shopping.dock.hitAddedLabel' : 'shopping.dock.hitLabel',
        {
          name: hit.name,
          department: hit.department,
        },
      )}
      accessibilityState={{ disabled: hit.isAdded, selected: hit.isAdded }}
      disabled={hit.isAdded}
      onPress={() => onPick(hit)}
      style={({ pressed }) => [variantStyles.row, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.name}>
        <Name name={hit.name} range={hit.range} />
      </View>
      <View style={styles.department}>
        <StyledText variant="meta" secondary numberOfLines={1}>
          {hit.department}
        </StyledText>
      </View>
      <View style={variantStyles.mark}>
        <Icon
          name={hit.isAdded ? 'check' : 'plus'}
          size={theme.metrics.iconButtonSmGlyph}
          intent={hit.isAdded ? 'onAccent' : 'accent'}
        />
      </View>
    </Pressable>
  );
};

interface CustomRowProps {
  hit: CustomHit;
  hasDivider: boolean;
  onPick: (hit: CustomHit) => void;
  testID?: string;
}

// «Додати «серветки»»: the typed name as is, into «Інше».
const CustomRow = ({ hit, hasDivider, onPick, testID }: CustomRowProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const variantStyles = styles.useVariants({ hasDivider, isAdded: false });
  const label = t('shopping.dock.custom', { name: hit.name });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('shopping.dock.hitLabel', {
        name: hit.name,
        department: hit.department,
      })}
      onPress={() => onPick(hit)}
      style={({ pressed }) => [variantStyles.row, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.name}>
        <StyledText variant="body" numberOfLines={1}>
          {label}
        </StyledText>
      </View>
      <View style={styles.department}>
        <StyledText variant="meta" secondary numberOfLines={1}>
          {hit.department}
        </StyledText>
      </View>
      <View style={variantStyles.mark}>
        <Icon name="plus" size={theme.metrics.iconButtonSmGlyph} intent="accent" />
      </View>
    </Pressable>
  );
};

// G1 «Поле „Продукт“ · Введення»: products from the catalogue in the add dock, the typed part of
// the name in bold blue, the department on the right and «+» to add; one already in the list has a
// filled check in its place. Last, unless the catalogue has exactly that name, «Додати «…»» adds
// what was typed to «Інше» (decision 11.12.2026). Nothing when there is neither.
export const ProductHits = ({ hits, onPick, custom, onPickCustom, testID }: ProductHitsProps) => {
  if (hits.length === 0 && !custom) return null;
  return (
    <View testID={testID}>
      {hits.map((hit, index) => (
        <HitRow
          key={hit.id}
          hit={hit}
          hasDivider={index > 0}
          onPick={onPick}
          testID={testID ? `${testID}-${hit.id}` : undefined}
        />
      ))}
      {custom && onPickCustom && (
        <CustomRow
          hit={custom}
          hasDivider={hits.length > 0}
          onPick={onPickCustom}
          testID={testID ? `${testID}-custom` : undefined}
        />
      )}
    </View>
  );
};
