/**
 * ConversationList: the sidebar list of the current user's conversations.
 *
 * Dumb/presentational: it receives items and callbacks via props and owns no
 * fetching. The active row is marked with aria-current for accessibility.
 */

import type { Conversation } from '../../types/api.ts';

interface ConversationListProps {
  items: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function ConversationList({ items, activeId, onSelect }: ConversationListProps) {
  if (items.length === 0) {
    return <p className="sidebar-empty">No conversations yet.</p>;
  }

  return (
    <ul className="conversation-list">
      {items.map((conversation) => (
        <li key={conversation.id}>
          <button
            type="button"
            className={conversation.id === activeId ? 'active' : undefined}
            aria-current={conversation.id === activeId ? 'true' : undefined}
            onClick={() => onSelect(conversation.id)}
          >
            {conversation.title ?? 'Untitled conversation'}
          </button>
        </li>
      ))}
    </ul>
  );
}
