import { render, screen } from '@testing-library/react-native';

import { ProcessAnimation } from '~/widgets/ProcessAnimation';

describe('ProcessAnimation', () => {
  it.each(['waiting', 'running', 'attention', 'done'] as const)(
    'draws the icon when %s',
    async state => {
      await render(<ProcessAnimation process="pot" state={state} size={40} testID="anim" />);

      expect(screen.getByTestId('anim')).toBeTruthy();
    },
  );
});
