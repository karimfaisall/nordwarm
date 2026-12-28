import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { ApiError } from '@nordwarm/contracts';
import type { Response } from 'express';
import { ModelUnavailable } from '../agent/chat-model.js';
import { ConversationError } from '../conversation/errors.js';

/** Gives every known failure a stable code the website can react to. */
@Catch(ConversationError, ModelUnavailable, HttpException)
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(error: ConversationError | ModelUnavailable | HttpException, host: ArgumentsHost): void {
    const { status, body } = this.describe(error);
    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }

  private describe(error: ConversationError | ModelUnavailable | HttpException): {
    status: number;
    body: ApiError;
  } {
    if (error instanceof ConversationError) {
      return { status: error.status, body: { code: error.code, message: error.message } };
    }
    if (error instanceof ModelUnavailable) {
      this.logger.warn(error.message);
      return {
        status: 503,
        body: { code: 'model_unavailable', message: 'The model did not answer.' },
      };
    }
    const status = error.getStatus();
    const code = status === 404 ? 'not_found' : 'invalid_request';
    return { status, body: { code, message: error.message } };
  }
}
