import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { SketchIcon } from '~/widgets/SketchIcon';

import styles from './styles';
import type { DishTile, DishTilesProps } from './types';

const Tile = ({ tile, onToggle }: { tile: DishTile; onToggle: DishTilesProps['onToggle'] }) => {
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={tile.label}
      accessibilityState={{ checked: tile.isSelected }}
      onPress={() => onToggle(tile.dishType)}
      style={({ pressed }) => [styles.tile(tile.isSelected), pressed && styles.pressed]}
      testID={`discover-dish-${tile.dishType}`}
    >
      {tile.isSelected && (
        <View style={styles.check}>
          <Icon name="check" size={theme.metrics.iconButtonXsGlyph} intent="onAccent" />
        </View>
      )}
      <SketchIcon art={tile.dishType} size={theme.metrics.dishTileArt} />
      <StyledText variant="meta" bold={tile.isSelected} isCentered numberOfLines={2}>
        {tile.label}
      </StyledText>
    </Pressable>
  );
};

// C3 «Чого хочеться» · «Тип страви»: twelve tiles with a drawing, several at once.
export const DishTiles = ({ tiles, onToggle }: DishTilesProps) => (
  <View style={styles.grid}>
    {tiles.map(tile => (
      <Tile key={tile.dishType} tile={tile} onToggle={onToggle} />
    ))}
  </View>
);
