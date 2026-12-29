import type { ErrorCode } from '@nordwarm/contracts';

export abstract class ConversationError extends Error {
  abstract readonly code: ErrorCode;
  abstract readonly status: number;
}

export class ConversationNotFound extends ConversationError {
  readonly code = 'not_found';
  readonly status = 404;
  override readonly message = 'This conversation does not exist.';
}

export class UnknownDevice extends ConversationError {
  readonly code = 'invalid_request';
  readonly status = 400;
  override readonly message = 'There is no sample heating with this name.';
}

export class NotPossibleNow extends ConversationError {
  readonly code = 'not_possible_now';
  readonly status = 409;
  override readonly message = 'The conversation is not at a point where this makes sense.';
}

export class DailyLimitReached extends ConversationError {
  readonly code = 'daily_limit_reached';
  readonly status = 429;
  override readonly message = 'The free model allowance for today is used up.';
}

export class VisitorLimitReached extends ConversationError {
  readonly code = 'visitor_limit_reached';
  readonly status = 429;
  override readonly message = 'This visitor started enough conversations for today.';
}
