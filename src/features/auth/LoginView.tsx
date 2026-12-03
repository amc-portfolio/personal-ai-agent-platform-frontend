/**
 * LoginView: local-only sign-in form (no registration — the single account
 * is created by the backend seeder).
 *
 * Data flow: the form owns its field values locally; on submit it calls the
 * `onLogin` prop (provided by App via useAuth). Success flips the auth state
 * in the hook and the whole app re-renders into ChatShell — this component
 * does not render "success" itself. Failures are shown in an alert region.
 */

import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../../services/api.ts';

interface LoginViewProps {
  /** Sign in; resolves when the session is established, rejects on failure. */
  onLogin: (email: string, password: string) => Promise<unknown>;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      // ApiError carries the backend's sanitized message; anything else
      // (network/timeout) gets a plain explanation.
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not sign in. Is the backend running and reachable?',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={handleSubmit} aria-busy={submitting}>
        <h1>Personal AI Agent Platform</h1>
        <p className="login-subtitle">Sign in with your local account.</p>

        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error !== null && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
