import { fireEvent, render, screen } from '@testing-library/react-native';

import { BookTabs } from '~/screens/BookTab/Book/sections/BookTabs';

const SECTIONS = [
  { value: 'all' as const, label: 'Усі' },
  { value: 'mine' as const, label: 'Мої' },
];

describe('BookTabs', () => {
  it('H1 «Закладки» · marks the chosen tab, switches, and ends with «+ Колекція»', async () => {
    const onSelect = jest.fn();
    const onCreate = jest.fn();
    await render(
      <BookTabs
        sections={SECTIONS}
        selected="all"
        onSelect={onSelect}
        onCreateCollection={onCreate}
      />,
    );

    expect(screen.getByTestId('book-section-all').props.accessibilityState).toMatchObject({
      selected: true,
    });
    await fireEvent.press(screen.getByTestId('book-section-mine'));
    await fireEvent.press(screen.getByTestId('book-collection-create'));

    expect(onSelect).toHaveBeenCalledWith('mine');
    expect(onCreate).toHaveBeenCalled();
  });
});
