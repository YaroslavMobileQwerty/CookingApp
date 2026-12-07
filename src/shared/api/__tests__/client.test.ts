import { getSupabase } from '~/shared/api/client';
import { getConfig } from '~/shared/config/environment';

jest.mock('~/shared/config/environment', () => ({ getConfig: jest.fn() }));

describe('getSupabase', () => {
  it('has no client while the build has no project', () => {
    jest.mocked(getConfig).mockReturnValue({ appEnv: 'development', appVersion: '0.1.0' });

    expect(getSupabase()).toBeNull();
  });

  it('creates one client and reuses it', () => {
    jest.mocked(getConfig).mockReturnValue({
      appEnv: 'development',
      appVersion: '0.1.0',
      supabase: { url: 'https://example.supabase.co', publishableKey: 'sb_publishable_x' },
    });

    const client = getSupabase();
    expect(client).not.toBeNull();
    expect(getSupabase()).toBe(client);
  });
});
