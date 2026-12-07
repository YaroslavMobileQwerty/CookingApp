import { fireEvent, render, screen } from '@testing-library/react-native';

import { PlanCard } from '~/screens/SystemScreens/Paywall/sections/PlanCard';

describe('PlanCard', () => {
  it('is a radio that names the plan and both prices', async () => {
    const onSelect = jest.fn();
    await render(
      <PlanCard
        title="Тиждень"
        badge="−80% на перший тиждень"
        regularPrice="$4.99"
        chargedPrice="$0.99"
        chargedNote="за перший тиждень"
        isSelected
        onSelect={onSelect}
        testID="plan"
      />,
    );

    const card = screen.getByTestId('plan');
    expect(card.props.accessibilityRole).toBe('radio');
    expect(card.props.accessibilityState).toEqual({ selected: true, checked: true });
    expect(card.props.accessibilityLabel).toBe(
      'Тиждень, −80% на перший тиждень, $4.99, $0.99, за перший тиждень',
    );
    await fireEvent.press(card);
    expect(onSelect).toHaveBeenCalled();
  });

  it('leaves out the crossed-out price when there is no saving', async () => {
    await render(
      <PlanCard
        title="Рік"
        chargedPrice="$39.99"
        chargedNote="на рік"
        isSelected={false}
        onSelect={jest.fn()}
      />,
    );

    expect(screen.queryByText('$4.99')).toBeNull();
    expect(screen.getByText('$39.99')).toBeTruthy();
  });
});
