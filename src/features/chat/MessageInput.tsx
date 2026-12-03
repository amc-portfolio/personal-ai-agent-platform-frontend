/**
 * MessageInput: the composer at the bottom of the chat pane.
 *
 * Owns the draft text locally. Enter sends, Shift+Enter inserts a newline.
 * The backend bounds message length at 20,000 characters (configurable);
 * the maxLength here keeps bad input from ever being sent.
 */

import { useState } from 'react';
import type { KeyboardEvent } from 'react';

const MAX_MESSAGE_CHARS = 20_000;

interface MessageInputProps {
  onSend: (content: string) => Promise<void>;
  sending: boolean;
}

export function MessageInput({ onSend, sending }: MessageInputProps) {
  const [draft, setDraft] = useState('');

  async function send() {
    const content = draft.trim();
    if (content === '' || sending) return;
    setDraft('');
    await onSend(content);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <form
      className="message-input"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label htmlFor="message-draft" className="visually-hidden">
        Message
      </label>
      <textarea
        id="message-draft"
        rows={3}
        maxLength={MAX_MESSAGE_CHARS}
        placeholder="Ask the agent something… (Enter to send, Shift+Enter for a new line)"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={sending}
      />
      <button type="submit" disabled={sending || draft.trim() === ''}>
        {sending ? 'Sending…' : 'Send'}
      </button>
    </form>
  );
}
