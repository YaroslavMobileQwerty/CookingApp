import { render, screen } from '@testing-library/react-native';

import { QuestionProgress } from '~/screens/EntryScreens/Tastes/sections/QuestionProgress';

describe('QuestionProgress', () => {
  it('reports the current question to screen readers', async () => {
    await render(<QuestionProgress total={4} current={1} accessibilityLabel="Питання 2 з 4" />);

    const bar = screen.getByLabelText('Питання 2 з 4');
    expect(bar.props.accessibilityValue).toEqual({ min: 1, max: 4, now: 2 });
  });
});
