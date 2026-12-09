import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { ProductHits } from '~/screens/ShoppingTab/ShoppingList/sections/ProductHits';

const HITS = [
  {
    id: 'milk',
    name: 'Молоко',
    department: 'Молочне та яйця',
    range: [0, 3] as const,
    isAdded: false,
  },
  { id: 'potato', name: 'Картопля', department: 'Овочі й фрукти', range: null, isAdded: false },
];

describe('ProductHits', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('names each product with its department and adds the tapped one', async () => {
    const onPick = jest.fn();
    await render(<ProductHits hits={HITS} onPick={onPick} testID="hits" />);

    expect(screen.getByText('Мол')).toBeTruthy();
    expect(screen.getByText('Картопля')).toBeTruthy();
    expect(screen.getByLabelText('Додати «Молоко», Молочне та яйця')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('hits-potato'));
    expect(onPick).toHaveBeenCalledWith(HITS[1]);
  });

  it('marks a product already in the list and does not add it again', async () => {
    const onPick = jest.fn();
    const added = { ...HITS[1]!, isAdded: true };
    await render(<ProductHits hits={[added]} onPick={onPick} testID="hits" />);

    const row = screen.getByTestId('hits-potato');
    expect(row).toHaveAccessibleName('«Картопля» вже в списку, Овочі й фрукти');
    expect(row).toBeDisabled();
    await fireEvent.press(row);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('draws nothing without hits', async () => {
    await render(<ProductHits hits={[]} onPick={jest.fn()} testID="hits" />);
    expect(screen.queryByTestId('hits')).toBeNull();
  });
});
