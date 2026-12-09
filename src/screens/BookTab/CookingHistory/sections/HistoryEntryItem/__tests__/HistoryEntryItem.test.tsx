import { fireEvent, render, screen } from '@testing-library/react-native';

import { HistoryEntryItem } from '~/screens/BookTab/CookingHistory/sections/HistoryEntryItem';
import i18n from '~/shared/i18n';

const ENTRY = {
  id: 's1:soup',
  title: 'Борщ',
  when: 'учора, 19:40',
  rating: 5,
  process: 'pot' as const,
  elapsed: 'Готувалось 1 год',
  servings: '4 порції',
  notes: [{ key: 'n1', text: 'менше оцту' }],
};

const handlers = () => ({ onToggle: jest.fn(), onOpenRecipe: jest.fn(), onCookAgain: jest.fn() });

describe('HistoryEntryItem', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('H3 «Запис» · folded, it says the title, the day and the stars', async () => {
    const on = handlers();
    await render(<HistoryEntryItem entry={ENTRY} isOpen={false} {...on} />);

    await fireEvent.press(screen.getByLabelText('Борщ, учора, 19:40, Оцінка 5 з 5'));

    expect(on.onToggle).toHaveBeenCalled();
    expect(screen.queryByTestId('history-details-s1:soup')).toBeNull();
  });

  it('H3 «Запис» · open, the title opens D1 and «Приготувати знову» cooks it again', async () => {
    const on = handlers();
    await render(<HistoryEntryItem entry={ENTRY} isOpen {...on} />);

    expect(screen.getByText('менше оцту')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('history-title-s1:soup'));
    await fireEvent.press(screen.getByTestId('history-cook-again-s1:soup'));
    await fireEvent.press(screen.getByLabelText(i18n.t('book.historyScreen.fold')));

    expect(on.onOpenRecipe).toHaveBeenCalled();
    expect(on.onCookAgain).toHaveBeenCalled();
    expect(on.onToggle).toHaveBeenCalled();
  });
});
