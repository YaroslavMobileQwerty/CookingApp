import { fireEvent, render, screen } from '@testing-library/react-native';

import { ProductSuggestions } from '~/widgets/ProductSuggestions';

describe('ProductSuggestions', () => {
  it('shows each product and reports the one tapped', async () => {
    const onPick = jest.fn();
    await render(
      <ProductSuggestions
        suggestions={[
          { id: 'onion', name: 'Цибуля' },
          { id: 'green-onion', name: 'Зелена цибуля' },
        ]}
        onPick={onPick}
        testID="suggest"
      />,
    );
    expect(screen.getByRole('button', { name: 'Цибуля' })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('suggest-green-onion'));
    expect(onPick).toHaveBeenCalledWith({ id: 'green-onion', name: 'Зелена цибуля' });
  });

  it('draws nothing without suggestions', async () => {
    await render(<ProductSuggestions suggestions={[]} onPick={jest.fn()} testID="suggest" />);
    expect(screen.queryByTestId('suggest')).toBeNull();
  });
});
