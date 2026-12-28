import type {
  ApiError,
  ConversationView,
  CustomerMessage,
  ErrorCode,
  StaffDecision,
  StartConversation,
} from '@nordwarm/contracts';

export class ApiFailure extends Error {
  constructor(readonly code: ErrorCode | 'unreachable') {
    super(code);
  }
}

export const api = {
  start: (body: StartConversation) => call('', body),
  get: (id: string) => call(`/${id}`),
  say: (id: string, body: CustomerMessage) => call(`/${id}/messages`, body),
  decide: (id: string, body: StaffDecision) => call(`/${id}/decision`, body),
  advance: (id: string) => call(`/${id}/advance`, {}),
  crash: (id: string) => call(`/${id}/crash`, {}),
};

async function call(path: string, body?: object): Promise<ConversationView> {
  const response = await fetch(`/api/conversations${path}`, {
    method: body ? 'POST' : 'GET',
    headers: body && { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => null);
  if (response?.ok) return response.json();

  const error: ApiError | null = (await response?.json().catch(() => null)) ?? null;
  throw new ApiFailure(error?.code ?? 'unreachable');
}
