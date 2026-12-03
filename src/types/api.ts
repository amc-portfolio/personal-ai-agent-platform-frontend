/**
 * TypeScript types for Laravel API v1 payloads.
 *
 * These mirror the documented contract (docs/API_CONTRACTS.md) and the
 * backend models' toSafeArray() methods. Keep them in sync with backend
 * changes; never widen them to `any` just to silence the compiler.
 */

export interface ApiMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

/** Server-controlled message roles; the client can only ever create `user`. */
export type MessageRole = 'user' | 'assistant' | 'tool';

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export type TaskStatus =
  | 'pending'
  | 'running'
  | 'waiting_for_approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface Task {
  id: string;
  status: TaskStatus;
  summary: string | null;
  conversation_id: string;
  created_at: string;
  updated_at: string;
}

/** Task reference returned by POST /conversations/{id}/messages (202). */
export interface TaskRef {
  id: string;
  status: TaskStatus;
  status_url: string;
}

export interface SendMessageResult {
  message: Message;
  task: TaskRef;
}

export interface ConversationDetail {
  conversation: Conversation;
  messages: Message[];
}
