import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { Stepper } from '~/shared/ui/components/Stepper';

describe('Stepper', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('shows the value and calls the handlers', async () => {
    const onDecrease = jest.fn();
    const onIncrease = jest.fn();
    await render(
      <Stepper value="2" caption="порції" onDecrease={onDecrease} onIncrease={onIncrease} />,
    );

    expect(screen.getByText('2')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Менше' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Більше' }));

    expect(onDecrease).toHaveBeenCalledTimes(1);
    expect(onIncrease).toHaveBeenCalledTimes(1);
  });

  it('inline, reads the value and the caption as one line', async () => {
    await render(
      <Stepper value="8" caption="порцій" onDecrease={jest.fn()} onIncrease={jest.fn()} isInline />,
    );

    expect(screen.getByText('8 порцій')).toBeTruthy();
  });

  it('blocks a side that reached its limit', async () => {
    const onDecrease = jest.fn();
    await render(
      <Stepper value="1" onDecrease={onDecrease} onIncrease={jest.fn()} canDecrease={false} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Менше' }));

    expect(onDecrease).not.toHaveBeenCalled();
  });
});
