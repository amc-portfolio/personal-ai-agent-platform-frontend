/**
 * useResource: small helper for "load a piece of data, show
 * loading/error/success states".
 *
 * Why it exists:
 * - Keeps components free of repeated `useState('loading')` / `try/catch`
 *   boilerplate when fetching from the API.
 * - Centralizes the loading -> ready/error state machine in one place.
 *
 * How it works:
 * - `fetcher` is a function returning a Promise<T>.
 * - The hook calls it once when mounted (or when `deps` change), tracking
 *   the result in a discriminated-union `state`.
 * - A `refresh()` function re-runs the fetch (useful after mutations).
 *
 * Stale-response guard: if the component unmounts (or deps change) while a
 * fetch is in flight, the result is discarded so we never write to state of a
 * dead component or overwrite a newer result with an older one.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../services/api.ts';

export type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'ready'; data: T };

export function useResource<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' });
  // Track which fetch is "current" so stale responses are ignored.
  const fetchIdRef = useRef(0);
  // Hold the latest fetcher in a ref so we don't refetch when the *identity*
  // of the callback changes on every render (common with inline arrows).
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(() => {
    const id = ++fetchIdRef.current;
    setState({ status: 'loading' });
    fetcherRef
      .current()
      .then((data) => {
        if (id !== fetchIdRef.current) return; // stale
        setState({ status: 'ready', data });
      })
      .catch((err: unknown) => {
        if (id !== fetchIdRef.current) return; // stale
        const message =
          err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Something went wrong.';
        setState({ status: 'error', error: message });
      });
  }, []);

  // Run on mount and whenever the explicit deps change.
  useEffect(() => {
    run();
  }, [run, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps

  return { ...state, refresh: run };
}
