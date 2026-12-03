/**
 * ChatShell: the authenticated screen — sidebar (conversation list) plus
 * the active conversation pane.
 *
 * Layout state: `selectedId` is the conversation the user explicitly chose.
 * The *active* conversation is derived during render (explicit selection
 * wins, otherwise the most recent one from the list) — no effect needed.
 *
 * Responsive: on narrow screens the sidebar is hidden behind the
 * "Conversations" toggle button (state: `sidebarOpen`).
 */

import { useState } from 'react';
import * as api from '../../services/api.ts';
import type { User } from '../../types/api.ts';
import { useResource } from '../../hooks/useResource.ts';
import { ConversationList } from './ConversationList.tsx';
import { ConversationView } from './ConversationView.tsx';

interface ChatShellProps {
  user: User;
  onLogout: () => Promise<void>;
}

export function ChatShell({ user, onLogout }: ChatShellProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const list = useResource(() => api.listConversations(), []);

  const items = list.status === 'ready' ? list.data.items : [];
  const activeId = selectedId ?? (items.length > 0 ? items[0].id : null);

  async function handleNewConversation() {
    setCreating(true);
    setCreateError(null);
    try {
      const conversation = await api.createConversation();
      setSelectedId(conversation.id);
      setSidebarOpen(false);
      list.refresh();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create a conversation.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className={`shell${sidebarOpen ? ' sidebar-open' : ''}`}>
      <button
        type="button"
        className="mobile-toggle"
        aria-expanded={sidebarOpen}
        onClick={() => setSidebarOpen((open) => !open)}
      >
        Conversations
      </button>

      <aside className="sidebar" aria-label="Conversations">
        <div className="sidebar-header">
          <h1>Agent Platform</h1>
          <p className="sidebar-user">
            {user.name} <button type="button" onClick={() => void onLogout()}>Sign out</button>
          </p>
        </div>

        <button
          type="button"
          className="new-conversation"
          onClick={() => void handleNewConversation()}
          disabled={creating}
        >
          {creating ? 'Creating…' : 'New conversation'}
        </button>
        {createError !== null && (
          <p className="sidebar-error" role="alert">
            {createError}
          </p>
        )}

        {list.status === 'loading' && <p role="status">Loading conversations…</p>}
        {list.status === 'error' && (
          <div role="alert">
            <p>Could not load conversations: {list.error}</p>
            <button type="button" onClick={() => list.refresh()}>
              Retry
            </button>
          </div>
        )}
        {list.status === 'ready' && (
          <ConversationList
            items={items}
            activeId={activeId}
            onSelect={(id) => {
              setSelectedId(id);
              setSidebarOpen(false);
            }}
          />
        )}
      </aside>

      <main className="chat-pane">
        {activeId !== null ? (
          <ConversationView key={activeId} conversationId={activeId} />
        ) : (
          <div className="center-pane">
            <h2>No conversation selected</h2>
            <p>Start a new conversation to begin.</p>
          </div>
        )}
      </main>
    </div>
  );
}
