import { afterEach, describe, expect, it, vi } from 'vitest';
import { serverEnv } from '../config/env.js';
import { createSupabaseUserClient } from '../config/supabase.js';

describe('createSupabaseUserClient', () => {
  const originalUrl = serverEnv.supabaseUrl;
  const originalAnonKey = serverEnv.supabaseAnonKey;

  afterEach(() => {
    serverEnv.supabaseUrl = originalUrl;
    serverEnv.supabaseAnonKey = originalAnonKey;
    vi.unstubAllGlobals();
  });

  it('sends the user JWT as Bearer Authorization alongside the anon apikey', async () => {
    serverEnv.supabaseUrl = 'https://example-project.supabase.co';
    serverEnv.supabaseAnonKey = 'test-anon-key';

    const capturedHeaders: Array<{ apikey: string | null; authorization: string | null }> = [];
    const mockFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      capturedHeaders.push({
        apikey: headers.get('apikey'),
        authorization: headers.get('Authorization'),
      });
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    vi.stubGlobal('fetch', mockFetch);

    const client = createSupabaseUserClient('user-jwt-token-abc');
    const { data, error } = await client.from('projects').select('id');

    expect(error).toBeNull();
    expect(data).toEqual([]);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(capturedHeaders[0]).toEqual({
      apikey: 'test-anon-key',
      authorization: 'Bearer user-jwt-token-abc',
    });
  });

  it('throws when SUPABASE_URL or SUPABASE_ANON_KEY is missing', () => {
    serverEnv.supabaseUrl = '';
    serverEnv.supabaseAnonKey = '';

    expect(() => createSupabaseUserClient('user-jwt-token-abc')).toThrow(
      'SUPABASE_URL and SUPABASE_ANON_KEY are required'
    );
  });
});
