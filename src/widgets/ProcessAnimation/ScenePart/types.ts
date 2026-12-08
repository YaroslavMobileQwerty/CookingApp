import type { SharedValue } from 'react-native-reanimated';

import type { ProcessColors } from '~/widgets/ProcessIcon/colors';

import type { ScenePart as ScenePartData } from '~/widgets/ProcessAnimation/scenes';

export interface ScenePartProps {
  part: ScenePartData;
  // The scene loop, in milliseconds from its start.
  clock: SharedValue<number>;
  size: number;
  colors: ProcessColors;
}
