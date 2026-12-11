import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { QueryPanelProps } from './types';

// C5 · плашка «з чого підібрано»: the path and its choice on one line, «Змінити» back to it.
export const QueryPanel = ({ label, summary, onChange }: QueryPanelProps) => {
  const { t } = useTranslation();
  return (
    <View style={styles.root} testID="discover-query">
      <View style={styles.dot} />
      <View style={styles.text}>
        <StyledText variant="meta" semibold accent>
          {label}
        </StyledText>
        <StyledText variant="bodySm" numberOfLines={1} testID="discover-query-summary">
          {summary}
        </StyledText>
      </View>
      <Button
        label={t('discover.pantry.change')}
        variant="ghost"
        size="md"
        onPress={onChange}
        testID="discover-query-change"
      />
    </View>
  );
};
