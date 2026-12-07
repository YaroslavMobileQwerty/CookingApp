import { fireEvent, render, screen } from '@testing-library/react-native';

import { ChipGroup } from '~/screens/EntryScreens/Tastes/sections/ChipGroup';

describe('ChipGroup', () => {
  it('shows each option with its state and reports a tap by key', async () => {
    const onToggle = jest.fn();
    await render(
      <ChipGroup
        title="Харчування"
        items={[
          { key: 'vegan', label: 'веганське', isSelected: true },
          { key: 'halal', label: 'халяль', isSelected: false },
        ]}
        onToggle={onToggle}
      />,
    );

    expect(screen.getByText('Харчування')).toBeTruthy();
    expect(
      screen.getByRole('checkbox', { name: 'веганське' }).props.accessibilityState,
    ).toMatchObject({ checked: true });

    await fireEvent.press(screen.getByRole('checkbox', { name: 'халяль' }));
    expect(onToggle).toHaveBeenCalledWith('halal');
  });
});
