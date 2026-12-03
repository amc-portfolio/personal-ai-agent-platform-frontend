/**
 * HTTP client for the Laravel API v1.
 *
 * Why this shape:
 * - All requests go through one `request()` helper so the base URL,
 *   credentials, headers, timeout and error handling live in one place.
 * - Sanctum stateful-SPA auth: the browser keeps the session in a cookie.
 *   Before any state-changing call we (once per page lifetime) fetch
 *   /sanctum/csrf-cookie to set the XSRF-TOKEN cookie, then echo that
 *   cookie into the X-XSRF-TOKEN header — Laravel's CSRF middleware
 *   accepts that header (same convention axios uses). No bearer token is
 *   stored anywhere in the browser.
 * - Responses use the documented envelopes:
 *     success: { "data": ..., "meta": ... }   (meta optional)
 *     error:   { "error": { code, message, details?, request_id } }
 *   `request()` unwraps success bodies and converts errors to ApiError.
 */

import type {
  ApiMeta,
  Conversation,
  ConversationDetail,
  SendMessageResult,
  Task,
  User,
} from '../types/api.ts';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

/** API base URL from environment; default matches backend .env.example. */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 30_000;

interface SuccessEnvelope<T> {
  data: T;
  meta?: ApiMeta;
}

interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
    request_id: string;
  };
}

/** fetch with credentials, JSON headers, and a timeout (abort after N ms). */
async function rawFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
      signal: init.signal ?? controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Unwrap the success envelope; throw ApiError for the error envelope. */
async function request<T>(path: string, init: RequestInit = {}): Promise<{ data: T; meta?: ApiMeta }> {
  const res = await rawFetch(path, init);

  if (!res.ok) {
    let code = 'http_error';
    let message = `Request failed with HTTP ${res.status}.`;
    let requestId: string | undefined;
    try {
      const body = (await res.json()) as Partial<ErrorEnvelope>;
      if (body.error) {
        code = body.error.code;
        message = body.error.message;
        requestId = body.error.request_id;
      }
    } catch {
      // Non-JSON error body (e.g. proxy error page); keep the generic message.
    }
    throw new ApiError(res.status, code, message, requestId);
  }

  const body = (await res.json()) as SuccessEnvelope<T>;
  return { data: body.data, meta: body.meta };
}

// --- CSRF cookie bootstrap (Sanctum) --------------------------------------

let csrfPromise: Promise<void> | null = null;

/**
 * GET /sanctum/csrf-cookie once per page lifetime. The promise is cached so
 * repeated state-changing calls don't re-fetch; after a failed bootstrap the
 * cache is dropped so the next call retries.
 */
function ensureCsrfCookie(): Promise<void> {
  csrfPromise ??= rawFetch('/sanctum/csrf-cookie').then((res) => {
    if (!res.ok) {
      csrfPromise = null;
      throw new ApiError(res.status, 'csrf_bootstrap_failed', 'Could not initialize the CSRF cookie.');
    }
  });
  return csrfPromise;
}

/** Echo the XSRF-TOKEN cookie as a header (Laravel's accepted CSRF header). */
function xsrfHeaders(): Record<string, string> {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
  return match ? { 'X-XSRF-TOKEN': decodeURIComponent(match[1]) } : {};
}

// --- Authentication ---------------------------------------------------------

export async function login(email: string, password: string): Promise<{ authenticated: boolean; user: User }> {
  await ensureCsrfCookie();
  const { data } = await request<{ authenticated: boolean; user: User }>('/api/v1/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    headers: xsrfHeaders(),
  });
  return data;
}

export async function me(): Promise<User> {
  const { data } = await request<User>('/api/v1/me');
  return data;
}

export async function logout(): Promise<{ authenticated: boolean }> {
  await ensureCsrfCookie();
  const { data } = await request<{ authenticated: boolean }>('/api/v1/logout', {
    method: 'POST',
    headers: xsrfHeaders(),
  });
  return data;
}

// --- Conversations and messages ---------------------------------------------

export async function listConversations(): Promise<{ items: Conversation[]; meta: ApiMeta }> {
  const { data, meta } = await request<Conversation[]>('/api/v1/conversations');
  return { items: data, meta: meta ?? { current_page: 1, per_page: data.length, total: data.length, last_page: 1 } };
}

export async function createConversation(title?: string): Promise<Conversation> {
  const { data } = await request<Conversation>('/api/v1/conversations', {
    method: 'POST',
    body: JSON.stringify(title === undefined ? {} : { title }),
    headers: xsrfHeaders(),
  });
  return data;
}

export async function getConversation(conversationId: string): Promise<ConversationDetail & { meta?: ApiMeta }> {
  const { data, meta } = await request<ConversationDetail>(`/api/v1/conversations/${conversationId}`);
  return { ...data, meta };
}

export async function sendMessage(conversationId: string, content: string): Promise<SendMessageResult> {
  await ensureCsrfCookie();
  const { data } = await request<SendMessageResult>(`/api/v1/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
    headers: xsrfHeaders(),
  });
  return data;
}

// --- Tasks --------------------------------------------------------------------

export async function getTask(taskId: string): Promise<Task> {
  const { data } = await request<Task>(`/api/v1/tasks/${taskId}`);
  return data;
}
