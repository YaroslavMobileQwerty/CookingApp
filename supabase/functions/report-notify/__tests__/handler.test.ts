import { handleReportNotify, type ReportNotifyDeps, reportEmail, shouldNotify } from '../handler';

const RECORD = {
  type: 'INSERT',
  table: 'reports',
  record: {
    id: 'rep-1',
    reporter_id: 'someone',
    target_kind: 'comment',
    target_id: 'c1',
    reason: 'offensive',
    comment: ' грубо ',
  },
};

const makeDeps = (overrides: Partial<ReportNotifyDeps> = {}): ReportNotifyDeps => ({
  secret: 's3cret',
  openCount: async () => 1,
  send: jest.fn().mockResolvedValue(undefined),
  logError: jest.fn(),
  ...overrides,
});

describe('handleReportNotify', () => {
  it('Т65 · emails the team about the first report of a thing, without the reporter', async () => {
    const deps = makeDeps();
    const reply = await handleReportNotify('s3cret', RECORD, deps);

    expect(reply).toEqual({ status: 200, body: { sent: true } });
    const email = jest.mocked(deps.send).mock.calls[0]?.[0];
    expect(email?.subject).toBe('Скарга: comment · offensive (1)');
    expect(email?.text).toContain('Коментар: грубо');
    expect(email?.text).toContain("select public.resolve_reports('comment', 'c1', 'hide');");
    expect(email?.text).not.toContain('someone');
  });

  it('stays quiet between the first and every fifth report', async () => {
    const deps = makeDeps({ openCount: async () => 3 });
    expect((await handleReportNotify('s3cret', RECORD, deps)).body).toEqual({ sent: false });
    expect(deps.send).not.toHaveBeenCalled();
    expect([1, 2, 4, 5, 10].map(shouldNotify)).toEqual([true, false, false, true, true]);
  });

  it('needs the webhook secret, and is unavailable until it is set', async () => {
    expect((await handleReportNotify('wrong', RECORD, makeDeps())).status).toBe(401);
    expect((await handleReportNotify(null, RECORD, makeDeps({ secret: undefined }))).status).toBe(
      503,
    );
  });

  it('refuses anything but a new report', async () => {
    const reply = await handleReportNotify('s3cret', { ...RECORD, type: 'UPDATE' }, makeDeps());
    expect(reply.status).toBe(400);
  });

  it('reports a failed send as unavailable, so the webhook can retry', async () => {
    const deps = makeDeps({ send: jest.fn().mockRejectedValue(new Error('Resend 500')) });
    expect((await handleReportNotify('s3cret', RECORD, deps)).status).toBe(503);
    expect(deps.logError).toHaveBeenCalled();
  });

  it('leaves out an empty comment', () => {
    const email = reportEmail(
      { target_kind: 'recipe', target_id: 'r1', reason: 'spam', comment: '  ' },
      5,
    );
    expect(email.text).not.toContain('Коментар');
  });
});
