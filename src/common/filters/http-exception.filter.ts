import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

import type { ErrorResponseBody, RequestWithCorrelationId } from '@/common/types/http.types';
import { getErrorMessage, getErrorStack } from '@/common/utils/error.util';
import {
  readHttpExceptionCode,
  readHttpExceptionMessage,
} from '@/common/utils/http-exception.util';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithCorrelationId>();
    const response = context.getResponse<Response>();
    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body: ErrorResponseBody = {
      code: readHttpExceptionCode(exception, statusCode),
      correlationId: request.correlationId,
      message: readHttpExceptionMessage(exception),
      path: request.originalUrl,
      statusCode,
      timestamp: new Date().toISOString(),
    };

    if (statusCode >= 500) {
      this.logger.error(
        `HTTP request failed: ${getErrorMessage(exception)}; correlationId=${request.correlationId}; path=${request.originalUrl}`,
        getErrorStack(exception),
      );
    }

    response.status(statusCode).json(body);
  }
}
