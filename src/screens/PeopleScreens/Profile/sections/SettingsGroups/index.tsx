import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { SettingsGroupsProps } from './types';

// I1 · the settings groups as a notebook page (variant В, 08.12.2026): full-width rows ruled in
// ink, each with its icon, its name and, by hand in blue, its current value. Each opens its own
// screen (I5).
export const SettingsGroups = ({ rows, onOpen }: SettingsGroupsProps) => {
  const { theme } = useUnistyles();

  return (
    <View style={styles.page}>
      {rows.map((row, index) => (
        <Pressable
          key={row.group}
          accessibilityRole="button"
          accessibilityLabel={[row.title, row.subtitle].filter(Boolean).join(', ')}
          onPress={() => onOpen(row.group)}
          style={({ pressed }) => [
            styles.row,
            index > 0 && styles.ruled,
            pressed && styles.pressed,
          ]}
          testID={`profile-settings-${row.group}`}
        >
          <Icon name={row.icon} size={theme.metrics.tabBarIcon} />
          <View style={styles.lines}>
            <StyledText variant="body" semibold numberOfLines={1}>
              {row.title}
            </StyledText>
            {row.subtitle ? (
              <StyledText variant="noteSm" accent numberOfLines={1}>
                {row.subtitle}
              </StyledText>
            ) : null}
          </View>
          <Icon name="chev" size={theme.metrics.iconButtonSmGlyph} />
        </Pressable>
      ))}
    </View>
  );
};
