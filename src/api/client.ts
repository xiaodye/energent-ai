import type {
  ConversationSummary,
  MessagesPageResponse,
  RawEvent,
} from '@/types/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function resolveUrl(path: string): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
  ) {
    return new URL(path, window.location.origin).toString();
  }
  return path;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(resolveUrl(url), { signal });
  if (!response.ok) {
    throw new ApiError(`请求失败 (${response.status})`, response.status);
  }
  return (await response.json()) as T;
}

export function fetchConversations(
  signal?: AbortSignal,
): Promise<ConversationSummary[]> {
  return fetchJson<ConversationSummary[]>('/api/conversations', signal);
}

export function fetchConversationMessages(
  conversationId: string,
  options?: { limit?: number; cursor?: string | null; signal?: AbortSignal },
): Promise<MessagesPageResponse> {
  const params = new URLSearchParams();
  params.set('limit', String(options?.limit ?? 100));
  if (options?.cursor) {
    params.set('cursor', options.cursor);
  }
  return fetchJson<MessagesPageResponse>(
    `/api/v1/shared/${encodeURIComponent(conversationId)}/messages?${params.toString()}`,
    options?.signal,
  );
}

export function fetchSubagentSteps(
  conversationId: string,
  callId: string,
  signal?: AbortSignal,
): Promise<RawEvent[]> {
  return fetchJson<RawEvent[]>(
    `/api/v1/shared/${encodeURIComponent(conversationId)}/subagents/${encodeURIComponent(callId)}/messages`,
    signal,
  );
}
