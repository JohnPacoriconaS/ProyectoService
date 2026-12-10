import {
  ArgumentsHost,
  Catch,
  HttpException,
  Logger,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { randomUUID } from 'node:crypto';
import type { RequestWithId } from './request-id.middleware.js';

@Catch()
export class RequestIdExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(RequestIdExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();
    const requestId = request.requestId ?? randomUUID();
    response.setHeader('X-Request-Id', requestId);

    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    if (status >= 500) {
      const errorType = exception instanceof Error ? exception.constructor.name : 'UnknownError';
      this.logger.error(`HTTP ${status} ${errorType}`, undefined, requestId);
      response.status(status).json({
        statusCode: status,
        message: status === 503 ? 'Service temporarily unavailable' : 'Internal server error',
      });
      return;
    }

    const payload = exception instanceof HttpException ? exception.getResponse() : {
      statusCode: 500,
      message: 'Internal server error',
    };
    response.status(status).json(payload);
  }
}
