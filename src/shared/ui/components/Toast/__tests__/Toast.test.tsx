import { fireEvent, render, screen } from '@testing-library/react-native';

import { Toast } from '~/shared/ui/components/Toast';

describe('Toast', () => {
  it('announces its message', async () => {
    await render(<Toast message="Збережено в книгу" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Збережено в книгу');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('runs its action', async () => {
    const onAction = jest.fn();
    await render(<Toast message="Видалено" actionLabel="Скасувати" onAction={onAction} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Скасувати' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
