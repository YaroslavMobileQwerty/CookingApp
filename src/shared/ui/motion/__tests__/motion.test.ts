import { ReduceMotion } from 'react-native-reanimated';

import { spring, timing } from '~/shared/ui/motion';
import { paperTheme } from '~/shared/ui/styles/theme';

describe('motion presets', () => {
  it('take their durations from the theme', () => {
    expect(timing.fast.duration).toBe(paperTheme.durations.fast);
    expect(timing.slow.duration).toBe(paperTheme.durations.slow);
  });

  it('all respect the system Reduce Motion setting', () => {
    for (const config of [...Object.values(timing), ...Object.values(spring)]) {
      expect(config.reduceMotion).toBe(ReduceMotion.System);
    }
  });

  it("springs bounce: their damping ratio is under 1, the durations are the theme's", () => {
    const { slow } = paperTheme.durations;
    expect(spring.bouncy.duration).toBe(2 * slow);
    expect(spring.soft.duration).toBe(3 * slow);
    for (const config of Object.values(spring)) {
      expect(config.dampingRatio).toBeLessThan(1);
    }
  });
});
