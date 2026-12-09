import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ComponentRef, createRef } from 'react';
import type { View } from 'react-native';

import { RowMenu } from '~/screens/RecipeScreens/Notebook/sections/RowMenu';

describe('RowMenu', () => {
  const anchor = createRef<ComponentRef<typeof View>>();

  it('E8 · a tap on an item runs it', async () => {
    const onReplace = jest.fn();
    await render(
      <RowMenu
        anchor={anchor}
        items={[
          { label: 'Замінити', icon: 'pen', onPress: onReplace, testID: 'row-replace' },
          { label: 'Нотатка', icon: 'note', onPress: jest.fn(), testID: 'row-note' },
        ]}
        onDismiss={jest.fn()}
        testID="row-actions"
      />,
    );

    await fireEvent.press(screen.getByRole('menuitem', { name: 'Замінити' }));

    expect(onReplace).toHaveBeenCalledTimes(1);
  });

  it('E8 · a tap outside the card closes it', async () => {
    const onDismiss = jest.fn();
    await render(
      <RowMenu
        anchor={anchor}
        items={[{ label: 'Замінити', icon: 'pen', onPress: jest.fn(), testID: 'row-replace' }]}
        onDismiss={onDismiss}
        testID="row-actions"
      />,
    );

    await fireEvent.press(screen.getByTestId('row-actions-dismiss'));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
