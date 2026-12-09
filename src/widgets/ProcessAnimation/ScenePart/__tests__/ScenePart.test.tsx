import { render, screen } from '@testing-library/react-native';
import { makeMutable } from 'react-native-reanimated';
import { View } from 'react-native';

import { ScenePart } from '~/widgets/ProcessAnimation/ScenePart';
import { PROCESS_SCENES } from '~/widgets/ProcessAnimation/scenes';

const colors = { line: '#000', fill: '#00f', detail: '#fff', flame: '#00f' };

describe('ScenePart', () => {
  it('draws a part with the parts riding on it', async () => {
    const clock = makeMutable(0);
    const [pan] = PROCESS_SCENES.pan;

    await render(
      <View testID="scene">
        <ScenePart part={pan!} clock={clock} size={44} colors={colors} />
      </View>,
    );

    expect(screen.getByTestId('scene')).toBeTruthy();
  });

  // The flames grow from the burner at the bottom of the grid, not from the middle of the icon.
  it('turns and grows a part around its own point', async () => {
    const clock = makeMutable(0);
    const flames = PROCESS_SCENES.pot.at(-1)!;

    await render(
      <View testID="scene">
        <ScenePart part={flames} clock={clock} size={56} colors={colors} />
      </View>,
    );

    const layer = screen.getByTestId('scene').children[0] as unknown as {
      props: { style: unknown };
    };
    const style = [layer.props.style].flat(Infinity) as { transform?: object[] }[];
    const transform = style.find(item => item?.transform)?.transform ?? [];
    // On the 56 grid at 56 pt the flames stand at y 56: 28 pt below the centre, and back.
    expect(transform).toEqual(expect.arrayContaining([{ translateY: 28 }, { translateY: -28 }]));
  });
});
