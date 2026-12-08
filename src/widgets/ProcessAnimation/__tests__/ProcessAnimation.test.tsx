import { render, screen } from '@testing-library/react-native';

import { useReduceMotion } from '~/shared/ui/motion';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';
import { partFrame } from '~/widgets/ProcessAnimation/partMotion';
import { PART_PERIOD_MS, SCENE_LOOP_MS } from '~/widgets/ProcessAnimation/scenes';

jest.mock('~/shared/ui/motion', () => ({
  ...jest.requireActual('~/shared/ui/motion'),
  useReduceMotion: jest.fn(() => false),
}));

describe('ProcessAnimation', () => {
  beforeEach(() => jest.mocked(useReduceMotion).mockReturnValue(false));

  it.each(['waiting', 'running', 'attention', 'done'] as const)(
    'draws the icon when %s',
    async state => {
      await render(<ProcessAnimation process="pot" state={state} size={40} testID="anim" />);

      expect(screen.getByTestId('anim')).toBeTruthy();
    },
  );

  it.each(['pot', 'pan', 'oven', 'kettle'] as const)(
    'plays the %s scene while running',
    async process => {
      await render(<ProcessAnimation process={process} state="running" size={40} testID="anim" />);

      expect(screen.getByTestId('anim')).toBeTruthy();
      expect(screen.queryByTestId('anim-still')).toBeNull();
    },
  );

  it('keeps the sway for «інше»: it has no scene', async () => {
    await render(<ProcessAnimation process="other" state="running" size={40} testID="anim" />);

    expect(screen.getByTestId('anim-still')).toBeTruthy();
  });

  it('shows the still icon when it needs the cook', async () => {
    await render(<ProcessAnimation process="pan" state="attention" size={40} testID="anim" />);

    expect(screen.getByTestId('anim-still')).toBeTruthy();
  });

  it('stays still with Reduce Motion on', async () => {
    jest.mocked(useReduceMotion).mockReturnValue(true);

    await render(<ProcessAnimation process="pot" state="running" size={40} testID="anim" />);

    expect(screen.getByTestId('anim-still')).toBeTruthy();
  });

  it('draws in white on the blue card', async () => {
    await render(
      <ProcessAnimation
        process="kettle"
        state="running"
        size={44}
        tone="lineOnAccent"
        testID="anim"
      />,
    );

    expect(screen.getByTestId('anim')).toBeTruthy();
  });
});

describe('partFrame', () => {
  const unit = 1;

  it('lets every period divide the loop, so it has no seam', () => {
    Object.values(PART_PERIOD_MS).forEach(period => expect(SCENE_LOOP_MS % period).toBe(0));
  });

  it('fades steam in and out as it rises', () => {
    expect(partFrame('steam', 0, 0, unit)).toMatchObject({ opacity: 0, translateY: 3 });
    expect(partFrame('steam', 0.3 * 1650, 0, unit).opacity).toBeCloseTo(1);
    expect(partFrame('steam', 1649, 0, unit).translateY).toBeLessThan(-5);
  });

  it('hops the lid and puts it back', () => {
    expect(partFrame('lid', 0.18 * 1100, 0, unit).translateY).toBeCloseTo(-2.6);
    expect(partFrame('lid', 0.9 * 1100, 0, unit)).toMatchObject({ translateY: 0, rotateDeg: 0 });
  });

  it('starts a part later in its cycle by its offset', () => {
    expect(partFrame('bubble', 0, 660, unit)).toEqual(partFrame('bubble', 660, 0, unit));
  });

  it('flickers flames from their base', () => {
    expect(partFrame('flames', 0, 0, unit).scaleY).toBeCloseTo(0.6);
    expect(partFrame('flames', 275, 0, unit).scaleY).toBeCloseTo(1.2);
  });

  it('rocks the pan five degrees each way', () => {
    expect(partFrame('rock', 0, 0, unit).rotateDeg).toBeCloseTo(-5);
    expect(partFrame('rock', 550, 0, unit).rotateDeg).toBeCloseTo(5);
  });

  it('glows the oven and raises the dish', () => {
    expect(partFrame('glow', 1100, 0, unit).opacity).toBeCloseTo(0.6);
    expect(partFrame('rise', 1100, 0, unit).scaleY).toBeCloseTo(1.15);
  });

  it('scales moves to the icon size', () => {
    expect(partFrame('sizzle', 0, 0, 2).translateY).toBe(4);
  });

  it('keeps a still part still', () => {
    expect(partFrame('still', 1234, 0, unit)).toEqual({
      opacity: 1,
      translateY: 0,
      rotateDeg: 0,
      scaleX: 1,
      scaleY: 1,
    });
  });
});
