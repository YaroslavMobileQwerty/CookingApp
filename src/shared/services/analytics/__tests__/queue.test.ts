import { loadQueue, saveQueue } from '~/shared/services/analytics/queue';
import { storage } from '~/shared/services/storage';

describe('analytics queue', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('survives a restart', () => {
    const event = {
      name: 'sheet_dismissed',
      properties: { sheet: 'sheet_filters' },
      occurredAt: 1,
    };
    saveQueue([event]);

    expect(loadQueue()).toEqual([event]);
  });

  it('drops entries that are not events', () => {
    storage.set(
      'analytics.queue',
      JSON.stringify([
        { name: 'sheet_dismissed', properties: {}, occurredAt: 2 },
        { name: 3 },
        null,
      ]),
    );

    expect(loadQueue()).toEqual([{ name: 'sheet_dismissed', properties: {}, occurredAt: 2 }]);
  });

  it('starts empty after unreadable data and reports it', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    storage.set('analytics.queue', '{not json');

    expect(loadQueue()).toEqual([]);
    expect(storage.getString('analytics.queue')).toBeUndefined();
    expect(warn).toHaveBeenCalledWith('[crashReporting] analytics.loadQueue', expect.any(Error));
    warn.mockRestore();
  });
});
