import { fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '~/shared/i18n';
import { PdfImportSheet } from '~/widgets/PdfImportSheet';
import type { PdfImportView } from '~/widgets/PdfImportSheet/types';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const renderSheet = async (view: PdfImportView) => {
  const handlers = {
    onBackground: jest.fn(),
    onToggle: jest.fn(),
    onConfirm: jest.fn(),
    onOpen: jest.fn(),
    onDismiss: jest.fn(),
  };
  await render(<PdfImportSheet isOpen view={view} {...handlers} />);
  return handlers;
};

describe('PdfImportSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('while the file is read, only «Продовжити у фоні» closes it', async () => {
    const { onBackground } = await renderSheet({ kind: 'waiting', stage: 'reading', count: 1 });

    expect(screen.getByText('Читаю PDF-файл…')).toBeTruthy();
    expect(screen.queryByLabelText('Закрити')).toBeNull();
    await fireEvent.press(screen.getByTestId('pdf-import-background'));
    expect(onBackground).toHaveBeenCalled();
  });

  it('counts the recipes being laid out', async () => {
    await renderSheet({ kind: 'waiting', stage: 'laying', count: 3 });
    expect(screen.getByText('Розкладаю рецепти: 3…')).toBeTruthy();
  });

  it('one recipe is laid out without a count', async () => {
    await renderSheet({ kind: 'waiting', stage: 'laying', count: 1 });
    expect(screen.getByText('Розкладаю рецепт…')).toBeTruthy();
  });

  it('lists the recipes found; «Додати» is off until one is ticked', async () => {
    const { onToggle } = await renderSheet({
      kind: 'found',
      titles: ['Омлет', 'Гречка'],
      picked: new Set(),
      max: 5,
    });

    expect(screen.getByText('Омлет')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pdf-import-recipe-1'));
    expect(onToggle).toHaveBeenCalledWith(1);
  });

  it('«Рецепт готовий»: «Відкрити» or «Пізніше»', async () => {
    const { onOpen, onDismiss } = await renderSheet({
      kind: 'ready',
      titles: ['Омлет'],
      failed: 0,
      limited: 0,
    });

    expect(screen.getByText('Рецепт готовий')).toBeTruthy();
    expect(
      screen.getByText('«Омлет» чекає в чернетках. Перевір його й збережи в книгу'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pdf-import-open'));
    await fireEvent.press(screen.getByTestId('pdf-import-later'));
    expect(onOpen).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalled();
  });

  it('says when the day’s limit left some recipes out', async () => {
    await renderSheet({ kind: 'ready', titles: ['Омлет', 'Гречка'], failed: 0, limited: 1 });

    expect(screen.getByText('Рецепти готові')).toBeTruthy();
    expect(screen.getByText('На решту не вистачило спроб на сьогодні')).toBeTruthy();
  });
});
