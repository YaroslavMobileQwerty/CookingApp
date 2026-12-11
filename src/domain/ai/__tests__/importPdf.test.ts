import {
  importPdfRequestSchema,
  MAX_PDF_BASE64,
  MAX_PDF_SPLIT_TEXT,
  readPdfPages,
  recipesFromSplit,
  usablePdfText,
} from '~/domain/ai/importPdf';

describe('importPdf', () => {
  it('keeps text long enough to be a recipe, tidied', () => {
    expect(usablePdfText('Омлет\n\n\n\nЯйця   3 шт\tМолоко 50 мл, збити й смажити')).toBe(
      'Омлет\n\nЯйця 3 шт Молоко 50 мл, збити й смажити',
    );
  });

  it('a scan with no text is not usable', () => {
    expect(usablePdfText('  \n \n ')).toBeNull();
    expect(usablePdfText('Сторінка 1')).toBeNull();
  });

  it('takes base64 up to 20 MB', () => {
    expect(importPdfRequestSchema.safeParse({ locale: 'uk', pdf: 'JVBERi0=' }).success).toBe(true);
    const tooBig = 'A'.repeat(MAX_PDF_BASE64 + 4);
    expect(importPdfRequestSchema.safeParse({ locale: 'uk', pdf: tooBig }).success).toBe(false);
  });
});

describe('readPdfPages', () => {
  it('joins the pages in order', async () => {
    const text = await readPdfPages(3, async pageNumber => `сторінка ${pageNumber}`);

    expect(text).toBe('сторінка 1\nсторінка 2\nсторінка 3');
  });

  it('stops reading a long book once the model has enough', async () => {
    const page = 'а'.repeat(MAX_PDF_SPLIT_TEXT / 4);
    const pageText = jest.fn(async () => page);

    await readPdfPages(300, pageText);

    expect(pageText).toHaveBeenCalledTimes(4);
  });
});

describe('recipesFromSplit', () => {
  const lines = ['Зміст', 'Омлет', 'Яйця 3 шт, молоко 50 мл', 'Збити й смажити на маслі 5 хв'];

  it('cuts the named lines out and clamps a range past the end', () => {
    expect(
      recipesFromSplit(lines, { recipes: [{ title: 'Омлет', firstLine: 2, lastLine: 40 }] }),
    ).toEqual([{ title: 'Омлет', text: lines.slice(1).join('\n') }]);
  });

  it('drops a range too short to be a recipe', () => {
    expect(
      recipesFromSplit(lines, { recipes: [{ title: 'Зміст', firstLine: 1, lastLine: 1 }] }),
    ).toEqual([]);
  });
});
