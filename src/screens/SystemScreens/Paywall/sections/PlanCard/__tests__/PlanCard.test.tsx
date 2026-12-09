import { fireEvent, render, screen } from '@testing-library/react-native';

import { PlanCard } from '~/screens/SystemScreens/Paywall/sections/PlanCard';

describe('PlanCard', () => {
  it('is a radio that reads the offer: the old price, the new one and the note', async () => {
    const onSelect = jest.fn();
    await render(
      <PlanCard
        title="Тиждень"
        price="$0.99"
        regularPrice="$4.99"
        offerNote="за перший тиждень!"
        caption="далі $4.99 щотижня"
        isSelected
        onSelect={onSelect}
        testID="plan"
      />,
    );

    const card = screen.getByTestId('plan');
    expect(card.props.accessibilityRole).toBe('radio');
    expect(card.props.accessibilityState).toEqual({ selected: true, checked: true });
    expect(card.props.accessibilityLabel).toBe(
      'Тиждень, $4.99, $0.99, за перший тиждень!, далі $4.99 щотижня',
    );
    expect(screen.getByText('за перший тиждень!')).toBeTruthy();
    await fireEvent.press(card);
    expect(onSelect).toHaveBeenCalled();
  });

  it('is one row with the saving and the price when there is no offer', async () => {
    await render(
      <PlanCard
        title="Рік"
        price="$39.99"
        priceNote="на рік"
        regularPrice="$259.48"
        badge="вигідніше на 85%"
        isSelected={false}
        onSelect={jest.fn()}
        testID="plan"
      />,
    );

    expect(screen.getByText('$39.99')).toBeTruthy();
    expect(screen.getByText('вигідніше на 85%')).toBeTruthy();
    expect(screen.getByTestId('plan-regular')).toHaveTextContent('$259.48');
    expect(screen.getByTestId('plan').props.accessibilityLabel).toBe(
      'Рік, вигідніше на 85%, $259.48, $39.99, на рік',
    );
  });
});
