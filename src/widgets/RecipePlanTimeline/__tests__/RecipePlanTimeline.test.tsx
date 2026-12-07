import { render, screen } from '@testing-library/react-native';

import { RecipePlanTimeline } from '~/widgets/RecipePlanTimeline';

describe('RecipePlanTimeline', () => {
  it('draws one lane per row', async () => {
    await render(
      <RecipePlanTimeline
        totalSec={600}
        rows={[
          {
            id: 'pot',
            label: 'Каструля',
            ink: 'first',
            bars: [{ id: 'a', startSec: 0, endSec: 600, isDone: false }],
          },
          {
            id: 'pan',
            label: 'Сковорідка',
            ink: 'second',
            bars: [{ id: 'b', startSec: 120, endSec: 300, isDone: true }],
          },
        ]}
        testID="timeline"
      />,
    );

    expect(screen.getByText('Каструля')).toBeTruthy();
    expect(screen.getByTestId('timeline').children).toHaveLength(2);
  });
});
