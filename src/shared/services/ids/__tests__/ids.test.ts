import { installId, newLocalId, newUuid } from '~/shared/services/ids';

describe('ids', () => {
  it('makes version 4 UUIDs the server accepts', () => {
    const ids = Array.from({ length: 50 }, newUuid);

    ids.forEach(id =>
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
    );
    expect(new Set(ids).size).toBe(50);
  });

  it('prefixes local ids', () => {
    expect(newLocalId('step')).toMatch(/^step-[0-9a-f]{8}$/);
  });

  it('keeps one install id for the installation', () => {
    const first = installId();

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(installId()).toBe(first);
  });
});
