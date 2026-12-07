import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { GLYPHS, type IconName } from '~/shared/ui/icons/glyphs';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { GALLERY_ICON_SIZE } from './styles';

const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

// Every interface icon, to compare with the design canvas.
export const IconsSection = () => (
  <View style={styles.grid}>
    {ICON_NAMES.map(name => (
      <View key={name} style={styles.cell}>
        <Icon name={name} size={GALLERY_ICON_SIZE} />
        <StyledText variant="micro" secondary numberOfLines={1}>
          {name}
        </StyledText>
      </View>
    ))}
  </View>
);
