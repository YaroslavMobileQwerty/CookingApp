import { fireEvent, render, screen } from '@testing-library/react-native';

import { EmptyState } from '~/shared/ui/components/EmptyState';

describe('EmptyState', () => {
  it('explains the emptiness and offers both ways out', async () => {
    const write = jest.fn();
    const find = jest.fn();
    await render(
      <EmptyState
        icon="book"
        title="Тут будуть твої рецепти"
        message="Запиши бабусин борщ або збережи рецепт із пошуку."
        action={{ label: 'Написати перший', onPress: write }}
        secondaryAction={{ label: 'Знайти рецепти', onPress: find }}
      />,
    );

    expect(screen.getByRole('header', { name: 'Тут будуть твої рецепти' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Написати перший' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Знайти рецепти' }));
    expect(write).toHaveBeenCalledTimes(1);
    expect(find).toHaveBeenCalledTimes(1);
  });
});
