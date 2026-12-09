import { fireEvent, render, screen } from '@testing-library/react-native';

import { CollectionShelf } from '~/screens/BookTab/Book/sections/CollectionShelf';

describe('CollectionShelf', () => {
  it('H1 «Колекція» · a card says its name and count and opens the collection', async () => {
    const onOpen = jest.fn();
    await render(
      <CollectionShelf
        collections={[{ id: 'c1', name: 'Сніданки', count: '5 рецептів', process: 'pan' }]}
        onOpen={onOpen}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Сніданки, 5 рецептів'));

    expect(onOpen).toHaveBeenCalledWith('c1');
  });
});
