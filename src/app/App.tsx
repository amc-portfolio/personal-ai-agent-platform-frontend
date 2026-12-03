/**
 * App: top-level component. It owns no data itself — it reads the auth
 * state from useAuth() and renders exactly one screen:
 *
 *   checking            -> "checking session" placeholder
 *   api_unavailable     -> backend connection problem + retry
 *   unauthenticated     -> LoginView
 *   authenticated       -> ChatShell
 *
 * There is no router: the app has one authenticated surface and one login
 * screen. Add a router only if a second top-level view actually appears.
 */

import { LoginView } from '../features/auth/LoginView.tsx';
import { ChatShell } from '../features/chat/ChatShell.tsx';
import { useAuth } from '../hooks/useAuth.ts';

export default function App() {
  const { state, login, logout, restore } = useAuth();

  switch (state.status) {
    case 'checking':
      return (
        <div className="center-screen" role="status">
          Checking your session…
        </div>
      );

    case 'api_unavailable':
      return (
        <div className="center-screen" role="alert">
          <h1>Cannot reach the backend</h1>
          <p>{state.error}</p>
          <p>Make sure the Laravel API is running (see the backend README) and the API base URL in <code>.env</code> is correct.</p>
          <button type="button" onClick={() => restore()}>
            Try again
          </button>
        </div>
      );

    case 'unauthenticated':
      return <LoginView onLogin={login} />;

    case 'authenticated':
      return <ChatShell user={state.user} onLogout={logout} />;
  }
}
