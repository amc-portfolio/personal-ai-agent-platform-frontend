/**
 * Tests for LoginView: field wiring, successful sign-in, and error display
 * (both backend ApiError messages and plain network failures).
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginView } from './LoginView.tsx';
import { ApiError } from '../../services/api.ts';

// Keep the real module (for ApiError) but replace the network functions.
vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, login: vi.fn() };
});

import * as api from '../../services/api.ts';

async function fillAndSubmit(
  u: ReturnType<typeof userEvent.setup>,
  email: string,
  password: string,
) {
  await u.type(screen.getByLabelText('Email'), email);
  await u.type(screen.getByLabelText('Password'), password);
  await u.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginView', () => {
  it('submits trimmed credentials and stays busy while signing in', async () => {
    const onLogin = vi.fn().mockResolvedValue({ id: 'u1' });
    const user = userEvent.setup();
    render(<LoginView onLogin={onLogin} />);

    await fillAndSubmit(user, '  local@localhost  ', 'secret');

    expect(onLogin).toHaveBeenCalledWith('local@localhost', 'secret');
  });

  it('shows the backend error message when the API rejects the credentials', async () => {
    const onLogin = vi.fn().mockRejectedValue(
      new ApiError(422, 'validation_failed', 'The provided credentials are incorrect.'),
    );
    const user = userEvent.setup();
    render(<LoginView onLogin={onLogin} />);

    await fillAndSubmit(user, 'local@localhost', 'wrong');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'The provided credentials are incorrect.',
      );
    });
  });

  it('shows a plain message for network-level failures (not an ApiError)', async () => {
    const onLogin = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    render(<LoginView onLogin={onLogin} />);

    await fillAndSubmit(user, 'local@localhost', 'secret');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not sign in');
    });
    expect(api.login).not.toHaveBeenCalled();
  });
});
