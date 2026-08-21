export interface RateLimitCounter {
  readonly count: number;
  readonly ttlSeconds: number;
}
