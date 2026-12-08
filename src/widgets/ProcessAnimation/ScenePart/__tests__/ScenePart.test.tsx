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
});
