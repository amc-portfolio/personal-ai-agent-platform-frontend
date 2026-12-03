/**
 * MessageList: renders persisted messages of one conversation.
 *
 * Content is rendered as plain text (React escapes it by default). The
 * contract says message content is untrusted Markdown; a safe Markdown
 * renderer is added when assistant content actually exists (Phase 2).
 */

import { useEffect, useRef } from 'react';
import type { Message, MessageRole } from '../../types/api.ts';

interface MessageListProps {
  messages: Message[];
}

const ROLE_LABELS: Record<MessageRole, string> = {
  user: 'You',
  assistant: 'Assistant',
  tool: 'Tool',
};

export function MessageList({ messages }: MessageListProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // Keep the view scrolled to the newest message as they arrive.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  if (messages.length === 0) {
    return <p className="empty-state">No messages yet. Send the first one below.</p>;
  }

  return (
    <ol className="message-list" ref={listRef} aria-live="polite" aria-label="Messages">
      {messages.map((message) => (
        <li key={message.id} className={`message message-${message.role}`}>
          <span className="message-role">{ROLE_LABELS[message.role]}</span>
          <p className="message-content">{message.content}</p>
          <time className="message-time" dateTime={message.created_at}>
            {new Date(message.created_at).toLocaleString()}
          </time>
        </li>
      ))}
    </ol>
  );
}
