import { fireEvent, render, screen } from '@testing-library/react-native';

import type { SuggestionCard } from '~/screens/TodayTab/Home/sections/SuggestionsBlock/types';
import { SuggestionsBlock } from '~/screens/TodayTab/Home/sections/SuggestionsBlock';
import i18n from '~/shared/i18n';

const card = (id: string, title: string, isSaved?: boolean): SuggestionCard => ({
  id,
  title,
  meta: '25 хв',
  process: 'pan',
  ...(isSaved === undefined ? {} : { isSaved }),
});

const CARDS = [card('r1', 'Сирники', false), card('r2', 'Омлет', true), card('r3', 'Мій суп')];

const handlers = () => ({ onOpen: jest.fn(), onBookmark: jest.fn(), onDiscover: jest.fn() });

describe('SuggestionsBlock', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('B1 · shows the cards; a tap passes the card and its place', async () => {
    const on = handlers();
    await render(<SuggestionsBlock state="cards" cards={CARDS} {...on} />);

    expect(screen.getByText('Сирники')).toBeTruthy();
    expect(screen.getByText('Омлет')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('home-suggestion-r2'));
    expect(on.onOpen).toHaveBeenCalledWith(CARDS[1], 1);
  });

  it('B1 · «Закладка на картці» saves or takes back; my own recipe has none', async () => {
    const on = handlers();
    await render(<SuggestionsBlock state="cards" cards={CARDS} {...on} />);

    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Прибрати зі збережених' })).toBeTruthy();
    expect(screen.queryByTestId('home-suggestion-bookmark-r3')).toBeNull();
    await fireEvent.press(screen.getByTestId('home-suggestion-bookmark-r1'));
    expect(on.onBookmark).toHaveBeenCalledWith(CARDS[0]);
    expect(on.onOpen).not.toHaveBeenCalled();
  });

  it('B1 · skeletons while loading, then «Не знаю, що хочу» stays', async () => {
    await render(<SuggestionsBlock state="loading" cards={[]} {...handlers()} />);

    expect(screen.getByTestId('home-suggestions-loading')).toBeTruthy();
    expect(screen.getByTestId('home-suggestions-discover')).toBeTruthy();
  });

  it('B1 · with nothing to show only «Не знаю, що хочу» is left', async () => {
    const on = handlers();
    await render(<SuggestionsBlock state="hidden" cards={[]} {...on} />);

    expect(screen.queryByTestId('home-suggestions-cards')).toBeNull();
    expect(screen.queryByTestId('home-suggestions-loading')).toBeNull();
    await fireEvent.press(screen.getByTestId('home-suggestions-discover'));
    expect(on.onDiscover).toHaveBeenCalled();
  });
});
