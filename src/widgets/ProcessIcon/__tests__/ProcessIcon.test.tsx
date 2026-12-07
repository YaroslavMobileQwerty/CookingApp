import { render, screen } from '@testing-library/react-native';

import { ProcessIcon } from '~/widgets/ProcessIcon';
import { PROCESS_ICONS } from '~/widgets/ProcessIcon/icons';

describe('ProcessIcon', () => {
  it('has the five processes of the timer sounds', () => {
    expect(Object.keys(PROCESS_ICONS)).toEqual(['pot', 'pan', 'oven', 'kettle', 'other']);
  });

  it.each(Object.keys(PROCESS_ICONS) as (keyof typeof PROCESS_ICONS)[])(
    'draws %s',
    async process => {
      await render(<ProcessIcon process={process} testID="icon" />);

      expect(screen.getByTestId('icon')).toBeTruthy();
    },
  );

  // docs/09 · «Іконки процесів»: details over the fill are drawn in `icon.onFill`.
  it('draws the clock hands over the fill in the on-fill colour', () => {
    const details = PROCESS_ICONS.other.filter(element => 'isOnFill' in element);

    expect(details).toEqual([{ kind: 'path', d: 'M28 20v10l7 5', isOnFill: true }]);
  });
});
