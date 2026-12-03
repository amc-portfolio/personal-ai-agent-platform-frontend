/**
 * Tests for the API client: envelope parsing, error mapping, and the
 * Sanctum CSRF bootstrap + header flow. `fetch` is stubbed per test.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from './api.ts';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const user = {
  id: 'u1',
  name: 'Local User',
  email: 'local@localhost',
  created_at: '2026-11-01T00:00:00Z',
};

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('request envelope handling', () => {
  it('unwraps the success envelope and sends credentialed JSON requests', async () => {
    fetchMock.mockResolvedValueOnce(json({ data: user }));

    const result = await api.me();

    expect(result).toEqual(user);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${api.API_BASE_URL}/api/v1/me`);
    expect(init.credentials).toBe('include');
    expect(init.headers).toMatchObject({ Accept: 'application/json' });
  });

  it('converts the error envelope into an ApiError with code and request id', async () => {
    fetchMock.mockResolvedValueOnce(
      json(
        {
          error: {
            code: 'unauthenticated',
            message: 'Authentication is required.',
            request_id: 'req-123',
          },
        },
        401,
      ),
    );

    await expect(api.me()).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'unauthenticated',
      message: 'Authentication is required.',
      requestId: 'req-123',
    });
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('<html>502 Bad Gateway</html>', { status: 502 }),
    );

    await expect(api.me()).rejects.toMatchObject({
      name: 'ApiError',
      status: 502,
      code: 'http_error',
    });
  });

  it('lets network failures surface as fetch errors (UI maps them to "backend unreachable")', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(api.me()).rejects.toThrow(TypeError);
  });
});

describe('login (Sanctum CSRF flow)', () => {
  it('boots the CSRF cookie first, then POSTs credentials with the XSRF header', async () => {
    // Fresh module instance so the cached CSRF bootstrap is cleared.
    vi.resetModules();
    const freshApi = await import('./api.ts');

    document.cookie = 'XSRF-TOKEN=abc%3Adef';

    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 200 })) // /sanctum/csrf-cookie
      .mockResolvedValueOnce(json({ data: { authenticated: true, user } })); // /api/v1/login

    const result = await freshApi.login('local@localhost', 'secret');

    expect(result).toEqual({ authenticated: true, user });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [csrfUrl, csrfInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(csrfUrl).toBe(`${freshApi.API_BASE_URL}/sanctum/csrf-cookie`);
    expect(csrfInit.credentials).toBe('include');

    const [loginUrl, loginInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(loginUrl).toBe(`${freshApi.API_BASE_URL}/api/v1/login`);
    expect(loginInit.method).toBe('POST');
    expect(loginInit.body).toBe(JSON.stringify({ email: 'local@localhost', password: 'secret' }));
    expect(loginInit.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-XSRF-TOKEN': 'abc:def',
    });
  });

  it('throws a descriptive ApiError when the CSRF bootstrap fails', async () => {
    vi.resetModules();
    const freshApi = await import('./api.ts');

    fetchMock.mockResolvedValueOnce(json({ data: null }, 500));

    await expect(freshApi.login('a@b.c', 'x')).rejects.toMatchObject({
      code: 'csrf_bootstrap_failed',
      status: 500,
    });
  });
});
