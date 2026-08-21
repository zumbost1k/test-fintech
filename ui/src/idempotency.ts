import { createIdempotencyKey } from './formatters.js';
import type { IdempotencyAttempt, IdempotencyOperation } from './types/ui.types.js';

export const resolveIdempotencyAttempt = (
  current: IdempotencyAttempt | null,
  signature: string,
  operation: IdempotencyOperation,
): IdempotencyAttempt =>
  current?.signature === signature
    ? current
    : { key: createIdempotencyKey(operation), signature };
