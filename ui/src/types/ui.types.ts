export type ActivityKind = 'error' | 'info' | 'success';
export type IdempotencyOperation = 'release' | 'reserve';
export type ToastKind = 'error' | 'success';

export interface IdempotencyAttempt {
  readonly key: string;
  readonly signature: string;
}
