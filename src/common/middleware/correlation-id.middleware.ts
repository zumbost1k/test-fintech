import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import type { NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { CORRELATION_ID_HEADER } from '@/common/constants/http.constants';
import { SAFE_IDENTIFIER_PATTERN } from '@/common/constants/validation.constants';
import type { RequestWithCorrelationId } from '@/common/types/http.types';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    const rawHeader = request.headers[CORRELATION_ID_HEADER];
    const suppliedId = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const correlationId =
      typeof suppliedId === 'string' && SAFE_IDENTIFIER_PATTERN.test(suppliedId)
        ? suppliedId
        : randomUUID();

    (request as RequestWithCorrelationId).correlationId = correlationId;
    response.setHeader(CORRELATION_ID_HEADER, correlationId);
    next();
  }
}
