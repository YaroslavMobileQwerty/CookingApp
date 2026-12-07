import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { Tag } from '~/shared/ui/components/Tag';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { StepsOverviewProps } from './types';

// F1 · «Кроки»: the shared queue before the start (the former D2). Not pressable.
export const StepsOverview = ({ steps }: StepsOverviewProps) => (
  <View style={styles.list} testID="prep-steps">
    {steps.map((step, index) => (
      <View key={step.id} style={styles.row}>
        <View style={styles.stripe(step.ink)} />
        <View style={styles.number}>
          <StyledText variant="caption" secondary>
            {index + 1}
          </StyledText>
        </View>
        <ProcessIcon process={step.process} ink={step.ink} />
        <View style={styles.title}>
          <StyledText variant="body" numberOfLines={2}>
            {step.title}
          </StyledText>
        </View>
        {step.timerTag && <Tag label={step.timerTag} ink={step.ink} />}
      </View>
    ))}
  </View>
);
