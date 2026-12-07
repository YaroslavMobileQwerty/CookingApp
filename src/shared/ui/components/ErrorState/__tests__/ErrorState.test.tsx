import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { ErrorState } from '~/shared/ui/components/ErrorState';

describe('ErrorState', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('offers to try again', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState icon="globe" title="Рецепт не завантажився" onRetry={onRetry} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Спробувати ще' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the retry in flight', async () => {
    await render(
      <ErrorState icon="globe" title="Рецепт не завантажився" onRetry={jest.fn()} isRetrying />,
    );

    expect(screen.getByRole('button', { name: 'Спробувати ще' })).toBeBusy();
  });
});
