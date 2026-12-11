import { isJobStale, jobFromRow, pdfJobPushBody, pdfJobPushKind } from '~/domain/ai/pdfJob';

const ROW = {
  id: '7d0c8f1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f',
  created_at: '2026-12-11T10:00:00.000Z',
};

describe('pdfJob', () => {
  it('reads a running, a done and a failed row', () => {
    expect(jobFromRow({ ...ROW, status: 'running', result: null, error: null }).status).toBe(
      'running',
    );
    const found = jobFromRow({
      ...ROW,
      status: 'done',
      result: { stage: 'found', recipes: [{ title: 'Омлет', text: 'Яйця, збити' }] },
      error: null,
    });
    expect(found).toMatchObject({ status: 'done', result: { stage: 'found' } });
    expect(jobFromRow({ ...ROW, status: 'failed', result: null, error: 'no_text' })).toMatchObject({
      status: 'failed',
      error: 'no_text',
    });
  });

  it('a done row with a broken result, or an unknown error, is a failure the app can show', () => {
    expect(
      jobFromRow({ ...ROW, status: 'done', result: { stage: 'x' }, error: null }),
    ).toMatchObject({
      status: 'failed',
      error: 'invalid_answer',
    });
    expect(jobFromRow({ ...ROW, status: 'failed', result: null, error: 'boom' })).toMatchObject({
      error: 'unavailable',
    });
  });

  it('a job is stale after ten minutes', () => {
    const createdAt = Date.parse(ROW.created_at);
    expect(isJobStale({ createdAt }, createdAt + 9 * 60 * 1000)).toBe(false);
    expect(isJobStale({ createdAt }, createdAt + 11 * 60 * 1000)).toBe(true);
  });

  it('the push says what came of the job, in the device language', () => {
    expect(pdfJobPushKind({ status: 'failed' })).toBe('failed');
    expect(pdfJobPushBody('ready_one', 'uk')).toBe('Рецепт із PDF-файлу готовий');
    expect(pdfJobPushBody('found', 'fr')).toBe('Your PDF is read. Pick the recipes to add');
  });
});
