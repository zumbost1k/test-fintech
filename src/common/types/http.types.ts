import type { Request } from 'express';

export interface RequestWithCorrelationId extends Request {
  correlationId: string;
}

export interface ErrorResponseBody {
  readonly code: string;
  readonly correlationId: string;
  readonly message: string | string[];
  readonly path: string;
  readonly statusCode: number;
  readonly timestamp: string;
}

export interface ExceptionPayload {
  readonly code?: unknown;
  readonly message?: unknown;
}
