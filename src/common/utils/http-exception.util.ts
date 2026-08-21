import { HttpException } from '@nestjs/common';

import type { ExceptionPayload } from '@/common/types/http.types';
import { isRecord, isStringArray } from './type-guards.util';

const isExceptionPayload = (value: unknown): value is ExceptionPayload => isRecord(value);

export const readHttpExceptionMessage = (exception: unknown): string | string[] => {
  if (!(exception instanceof HttpException)) {
    return 'Internal server error';
  }

  const payload: unknown = exception.getResponse();

  if (typeof payload === 'string') {
    return payload;
  }

  if (isExceptionPayload(payload)) {
    if (typeof payload.message === 'string') {
      return payload.message;
    }

    if (isStringArray(payload.message)) {
      return payload.message;
    }
  }

  return exception.message;
};

export const readHttpExceptionCode = (exception: unknown, statusCode: number): string => {
  if (exception instanceof HttpException) {
    const payload: unknown = exception.getResponse();

    if (isExceptionPayload(payload) && typeof payload.code === 'string') {
      return payload.code;
    }
  }

  return `HTTP_${statusCode.toString()}`;
};
