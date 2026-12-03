/**
 * useAuth: app-level session state for the Sanctum SPA.
 *
 * The source of truth is the Laravel session cookie — the browser never
 * stores credentials. On mount we call GET /api/v1/me to restore the session:
 *
 *   200 user      -> authenticated (restore user profile)
 *   401           -> unauthenticated (show login)
 *   network error -> api_unavailable (backend not running / wrong URL)
 *
 * login() and logout() just call the API and update the cached user.
 */

import { useCallback, useEffect, useState } from 'react';
import * as api from '../services/api.ts';
import type { User } from '../types/api.ts';

export type AuthState =
  | { status: 'checking' }
  | { status: 'authenticated'; user: User }
  | { status: 'unauthenticated' }
  | { status: 'api_unavailable'; error: string };

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: 'checking' });

  const restore = useCallback(() => {
    setState({ status: 'checking' });
    api
      .me()
      .then((user) => setState({ status: 'authenticated', user }))
      .catch((err: unknown) => {
        if (err instanceof api.ApiError && err.status === 401) {
          setState({ status: 'unauthenticated' });
        } else {
          const message = err instanceof Error ? err.message : 'Could not reach the backend.';
          setState({ status: 'api_unavailable', error: message });
        }
      });
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const result = await api.login(email, password);
    setState({ status: 'authenticated', user: result.user });
    return result.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.logout();
    } catch {
      // Even if the API call fails we still drop the cached user locally;
      // the next restore will tell the truth about the session.
    } finally {
      setState({ status: 'unauthenticated' });
    }
  }, []);

  return { state, login, logout, restore };
}
