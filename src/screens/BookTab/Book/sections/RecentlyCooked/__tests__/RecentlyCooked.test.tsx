import { fireEvent, render, screen } from '@testing-library/react-native';

import { RecentlyCooked } from '~/screens/BookTab/Book/sections/RecentlyCooked';
import i18n from '~/shared/i18n';

const DISH = {
  id: 's1:soup',
  recipeId: 'soup',
  title: 'Борщ',
  when: 'учора',
  process: 'pot' as const,
};

describe('RecentlyCooked', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('H1 «Нещодавно готували» · a dish opens with its place, «Уся історія» opens H3', async () => {
    const onOpen = jest.fn();
    const onOpenHistory = jest.fn();
    await render(<RecentlyCooked dishes={[DISH]} onOpen={onOpen} onOpenHistory={onOpenHistory} />);

    await fireEvent.press(screen.getByLabelText('Борщ, учора'));
    await fireEvent.press(screen.getByTestId('book-history'));

    expect(onOpen).toHaveBeenCalledWith(DISH, 0);
    expect(onOpenHistory).toHaveBeenCalled();
  });
});
