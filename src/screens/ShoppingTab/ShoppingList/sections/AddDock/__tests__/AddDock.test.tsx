import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import i18n from '~/shared/i18n';
import { AddDock } from '~/screens/ShoppingTab/ShoppingList/sections/AddDock';
import type { AddDockProps } from '~/screens/ShoppingTab/ShoppingList/sections/AddDock/types';

const props = (overrides: Partial<AddDockProps> = {}): AddDockProps => ({
  isOpen: false,
  mode: 'product',
  query: '',
  isRaised: false,
  onOpen: jest.fn(),
  onClose: jest.fn(),
  onModeChange: jest.fn(),
  onQuery: jest.fn(),
  onSubmit: jest.fn(),
  ...overrides,
});

describe('AddDock', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('is a single «+» while closed', async () => {
    const onOpen = jest.fn();
    await render(<AddDock {...props({ onOpen })} testID="dock" />);

    expect(screen.queryByTestId('dock')).toBeNull();
    await fireEvent.press(screen.getByTestId('shopping-add-open'));
    expect(onOpen).toHaveBeenCalled();
  });

  it('opens with the switch, the results, the field and «×» that clears the text', async () => {
    const onSubmit = jest.fn();
    const onQuery = jest.fn();
    const onModeChange = jest.fn();
    await render(
      <AddDock
        {...props({
          isOpen: true,
          query: 'мол',
          caption: '4 продукти',
          onSubmit,
          onQuery,
          onModeChange,
        })}
        testID="dock"
      >
        <Text>results</Text>
      </AddDock>,
    );

    expect(screen.getByText('4 продукти')).toBeTruthy();
    expect(screen.getByText('results')).toBeTruthy();
    expect(screen.getByTestId('shopping-add-product-field')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Стерти введене'));
    expect(onQuery).toHaveBeenCalledWith('');
    expect(onSubmit).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('Рецепт'));
    expect(onModeChange).toHaveBeenCalledWith('recipe');
  });

  it('closes on a tap outside and keeps «+» off while the field is empty', async () => {
    const onClose = jest.fn();
    await render(<AddDock {...props({ isOpen: true, onClose })} />);
    expect(screen.getByTestId('shopping-add-clear')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('shopping-add-close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('clears the recipe search too', async () => {
    const onQuery = jest.fn();
    await render(<AddDock {...props({ isOpen: true, mode: 'recipe', query: 'бор', onQuery })} />);
    await fireEvent.press(screen.getByTestId('shopping-add-clear'));
    expect(onQuery).toHaveBeenCalledWith('');
  });
});
