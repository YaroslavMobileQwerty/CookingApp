import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { ProductHits } from '~/screens/ShoppingTab/ShoppingList/sections/ProductHits';

const HITS = [
  { id: 'milk', name: 'Молоко', department: 'Молочне та яйця', range: [0, 3] as const },
  { id: 'potato', name: 'Картопля', department: 'Овочі й фрукти', range: null },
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

  it('draws nothing without hits', async () => {
    await render(<ProductHits hits={[]} onPick={jest.fn()} testID="hits" />);
    expect(screen.queryByTestId('hits')).toBeNull();
  });
});
