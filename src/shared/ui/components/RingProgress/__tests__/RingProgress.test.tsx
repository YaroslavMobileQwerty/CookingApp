import { render, screen } from '@testing-library/react-native';

import { RingProgress } from '~/shared/ui/components/RingProgress';
import { StyledText } from '~/shared/ui/components/StyledText';

const SIZE = 72;
const THICKNESS = 6;
const CIRCUMFERENCE = 2 * Math.PI * ((SIZE - THICKNESS) / 2);

const offsetOf = async (progress: number) => {
  await render(
    <RingProgress progress={progress} size={SIZE} thickness={THICKNESS} testID="ring" />,
  );
  // react-native-svg drops a zero offset from the native props.
  return Number(screen.getByTestId('ring-arc').props.strokeDashoffset ?? 0);
};

describe('RingProgress', () => {
  it('fills the arc in proportion to progress', async () => {
    expect(await offsetOf(0.25)).toBeCloseTo(CIRCUMFERENCE * 0.75);
  });

  it('clamps progress to the ring', async () => {
    expect(await offsetOf(1.4)).toBeCloseTo(0);
    expect(await offsetOf(-1)).toBeCloseTo(CIRCUMFERENCE);
  });

  it('draws its content in the centre', async () => {
    await render(
      <RingProgress progress={0.5} size={SIZE} thickness={THICKNESS} ink="second">
        <StyledText variant="tag">5</StyledText>
      </RingProgress>,
    );

    expect(screen.getByText('5')).toBeTruthy();
  });
});
