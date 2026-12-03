/**
 * ConversationView: messages + composer for one conversation.
 *
 * Mounted with key={conversationId} from ChatShell, so switching
 * conversations remounts this component and re-fetches that conversation's
 * data — no cross-conversation state to clean up manually.
 *
 * Send flow: POST /conversations/{id}/messages returns 202 with the
 * persisted user message and a task in `pending` state. Agent execution
 * (assistant replies, live events) arrives in Phase 2/3; until then the task
 * stays pending and is shown as such.
 */

import { useState } from 'react';
import * as api from '../../services/api.ts';
import type { Message, TaskRef } from '../../types/api.ts';
import { useResource } from '../../hooks/useResource.ts';
import { MessageList } from './MessageList.tsx';
import { MessageInput } from './MessageInput.tsx';

interface ConversationViewProps {
  conversationId: string;
}

/** Merge server messages with ones sent this session, de-duplicated by id. */
function mergeMessages(server: Message[], sent: Message[]): Message[] {
  const seen = new Set<string>();
  const merged: Message[] = [];
  for (const message of [...server, ...sent]) {
    if (seen.has(message.id)) continue;
    seen.add(message.id);
    merged.push(message);
  }
  return merged;
}

export function ConversationView({ conversationId }: ConversationViewProps) {
  const detail = useResource(() => api.getConversation(conversationId), [conversationId]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  // Messages persisted by a send in this session, shown until the refresh
  // (or the server copy) is available.
  const [sentMessages, setSentMessages] = useState<Message[]>([]);
  const [pendingTask, setPendingTask] = useState<TaskRef | null>(null);

  const serverMessages = detail.status === 'ready' ? detail.data.messages : [];
  
  async function handleSend(content: string) {
    setSending(true);
    setSendError(null);
    try {
      
      const result = await api.sendMessage(conversationId, content);
      setSentMessages((prev) => [...prev, result.message]);
      setPendingTask(result.task);
      // Pull the durable state again; the merged list de-duplicates the
      // optimistic copy once the server copy lands.

      //todo add update conversation when empty servermessage and first sent message, truncate it and use as the title of the convo.
      detail.refresh();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not send the message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="conversation-view">
      <div className="conversation-toolbar">
        {pendingTask !== null && (
          <span className="task-note" role="status">
            Task {pendingTask.id} is {pendingTask.status}
          </span>
        )}
        {sendError !== null && (
          <span className="task-note task-note-error" role="alert">
            {sendError}
          </span>
        )}
      </div>

      {detail.status === 'loading' && <p role="status">Loading messages…</p>}
      {detail.status === 'error' && (
        <div role="alert">
          <p>Could not load this conversation: {detail.error}</p>
          <button type="button" onClick={() => detail.refresh()}>
            Retry
          </button>
        </div>
      )}
      {detail.status === 'ready' && (
        <MessageList messages={mergeMessages(serverMessages, sentMessages)} />
      )}

      <MessageInput onSend={handleSend} sending={sending} />
    </section>
  );
}
