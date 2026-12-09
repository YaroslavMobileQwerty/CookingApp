import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { palette } from '~/shared/ui/styles/tokens';

const OPTIONS = [
  { value: 'all', label: 'Усі' },
  { value: 'friends', label: 'Друзі' },
  { value: 'book', label: 'Моя книга' },
] as const;

describe('SegmentedControl', () => {
  it('marks the selected option', async () => {
    await render(
      <SegmentedControl options={OPTIONS} selectedValue="friends" onChange={jest.fn()} />,
    );

    expect(screen.getByRole('radio', { name: 'Друзі' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Усі' })).not.toBeChecked();
  });

  it('reports the option that was pressed', async () => {
    const onChange = jest.fn();
    await render(<SegmentedControl options={OPTIONS} selectedValue="all" onChange={onChange} />);

    await fireEvent.press(screen.getByRole('radio', { name: 'Моя книга' }));

    expect(onChange).toHaveBeenCalledWith('book');
  });

  it('fills the selected pill with the accent in the accent tone', async () => {
    await render(
      <SegmentedControl
        options={OPTIONS}
        selectedValue="all"
        onChange={jest.fn()}
        tone="accent"
        testID="sort"
      />,
    );

    expect(screen.getByTestId('sort-all')).toHaveStyle({ backgroundColor: palette.blue });
    expect(screen.getByTestId('sort-book')).not.toHaveStyle({ backgroundColor: palette.blue });
  });

  it('shows a count next to the label, and none at zero', async () => {
    await render(
      <SegmentedControl
        options={[
          { value: 'friends', label: 'Друзі', badge: 0 },
          { value: 'requests', label: 'Запити', badge: 2 },
        ]}
        selectedValue="friends"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByRole('radio', { name: 'Запити, 2' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Друзі' })).toBeTruthy();
  });
});
