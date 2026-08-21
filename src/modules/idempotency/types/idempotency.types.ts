import type { EntityManager } from 'typeorm';

import type { IdempotencyOperation } from './idempotency.enums';

export type ResponseGuard<TResponse> = (value: unknown) => value is TResponse;

export interface IdempotencyClaimCommand<TResponse> {
  readonly guard: ResponseGuard<TResponse>;
  readonly key: string;
  readonly manager: EntityManager;
  readonly operation: IdempotencyOperation;
  readonly requestHash: string;
}

export type IdempotencyClaim<TResponse> =
  | { readonly kind: 'owned' }
  | { readonly kind: 'replay'; readonly response: TResponse; readonly statusCode: number };

export interface CompleteIdempotencyCommand<TResponse> {
  readonly key: string;
  readonly manager: EntityManager;
  readonly operation: IdempotencyOperation;
  readonly response: TResponse;
  readonly statusCode: number;
}

export interface IdempotencyUpdateResultRow {
  readonly affected: number;
}
