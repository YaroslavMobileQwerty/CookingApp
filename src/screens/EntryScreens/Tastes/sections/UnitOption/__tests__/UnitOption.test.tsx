import { fireEvent, render, screen } from '@testing-library/react-native';

import { UnitOption } from '~/screens/EntryScreens/Tastes/sections/UnitOption';

describe('UnitOption', () => {
  it('is a radio with its examples and reports a tap', async () => {
    const onSelect = jest.fn();
    await render(
      <UnitOption title="Метричні" examples="г, кг, мл, л, °C" isSelected onSelect={onSelect} />,
    );

    const option = screen.getByRole('radio', { name: 'Метричні, г, кг, мл, л, °C' });
    expect(option.props.accessibilityState).toMatchObject({ checked: true });

    await fireEvent.press(option);
    expect(onSelect).toHaveBeenCalled();
  });
});
