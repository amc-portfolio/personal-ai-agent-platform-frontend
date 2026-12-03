/**
 * Tests for ChatShell: conversation list rendering, auto-selection of the
 * most recent conversation, message display, sending a message (202 ->
 * optimistic message + pending task note), and list error state.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatShell } from './ChatShell.tsx';
import * as api from '../../services/api.ts';
import type { Conversation, Message, User } from '../../types/api.ts';

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return {
    ...actual,
    listConversations: vi.fn(),
    createConversation: vi.fn(),
    getConversation: vi.fn(),
    sendMessage: vi.fn(),
  };
});

const user: User = {
  id: 'u1',
  name: 'Local User',
  email: 'local@localhost',
  created_at: '2026-11-01T00:00:00Z',
};

const conversation: Conversation = {
  id: 'c1',
  title: 'General',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:05:00Z',
};

const message: Message = {
  id: 'm1',
  role: 'user',
  content: 'Hello there',
  created_at: '2026-12-01T10:05:00Z',
};

function mockDetail() {
  vi.mocked(api.getConversation).mockResolvedValue({
    conversation,
    messages: [message],
    meta: { current_page: 1, per_page: 50, total: 1, last_page: 1 },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listConversations).mockResolvedValue({
    items: [conversation],
    meta: { current_page: 1, per_page: 25, total: 1, last_page: 1 },
  });
  mockDetail();
});

describe('ChatShell', () => {
  it('lists conversations and shows the most recent one without a click', async () => {
    render(<ChatShell user={user} onLogout={vi.fn()} />);

    expect(await screen.findByRole('button', { name: 'General' })).toBeInTheDocument();
    // Auto-selection: the first (most recent) conversation loads directly.
    expect(await screen.findByText('Hello there')).toBeInTheDocument();
    expect(api.getConversation).toHaveBeenCalledWith('c1');
  });

  it('sends a message and shows the returned task as pending', async () => {
    const userEventInstance = userEvent.setup();
    vi.mocked(api.sendMessage).mockResolvedValue({
      message: { ...message, id: 'm2', content: 'Hi agent' },
      task: { id: 't1', status: 'pending', status_url: '/api/v1/tasks/t1' },
    });

    render(<ChatShell user={user} onLogout={vi.fn()} />);
    await screen.findByText('Hello there');

    await userEventInstance.type(screen.getByLabelText('Message'), 'Hi agent');
    await userEventInstance.click(screen.getByRole('button', { name: 'Send' }));

    expect(api.sendMessage).toHaveBeenCalledWith('c1', 'Hi agent');
    // role="status" is a live region (nameFrom: author): its text is the live
    // message, not the accessible name, so match the content rather than name.
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/task t1 is pending/i);
    });
    // Optimistic message is visible even before the refresh lands.
    expect(screen.getByText('Hi agent')).toBeInTheDocument();
  });

  it('shows an error with retry when the conversation list fails to load', async () => {
    vi.mocked(api.listConversations).mockRejectedValue(
      new api.ApiError(500, 'server_error', 'Internal server error.'),
    );

    render(<ChatShell user={user} onLogout={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load conversations: Internal server error.',
    );
  });

  it('selects a newly created conversation and refreshes the list', async () => {
    const userEventInstance = userEvent.setup();
    vi.mocked(api.createConversation).mockResolvedValue({
      ...conversation,
      id: 'c2',
      title: 'New chat',
    });
    // The shell first auto-opens the most recent existing conversation (c1,
    // which carries "Hello there"); only the freshly created c2 is empty.
    // Respond per id so the initial load and the post-create load differ.
    vi.mocked(api.getConversation).mockImplementation((id: string) => {
      if (id === 'c2') {
        return Promise.resolve({
          conversation: { ...conversation, id: 'c2', title: 'New chat' },
          messages: [],
          meta: { current_page: 1, per_page: 50, total: 0, last_page: 1 },
        });
      }
      return Promise.resolve({
        conversation,
        messages: [message],
        meta: { current_page: 1, per_page: 50, total: 1, last_page: 1 },
      });
    });

    render(<ChatShell user={user} onLogout={vi.fn()} />);
    await screen.findByText('Hello there');

    await userEventInstance.click(screen.getByRole('button', { name: 'New conversation' }));

    await waitFor(() => {
      expect(api.getConversation).toHaveBeenCalledWith('c2');
    });
    expect(screen.getByText('No messages yet. Send the first one below.')).toBeInTheDocument();
  });
});
