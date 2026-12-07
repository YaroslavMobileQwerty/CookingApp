import { ReduceMotion } from 'react-native-reanimated';

import { timing } from '~/shared/ui/motion';
import { paperTheme } from '~/shared/ui/styles/theme';

describe('motion presets', () => {
  it('take their durations from the theme', () => {
    expect(timing.fast.duration).toBe(paperTheme.durations.fast);
    expect(timing.slow.duration).toBe(paperTheme.durations.slow);
  });

  it('all respect the system Reduce Motion setting', () => {
    for (const config of Object.values(timing)) {
      expect(config.reduceMotion).toBe(ReduceMotion.System);
    }
  });
});
