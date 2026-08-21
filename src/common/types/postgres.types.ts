export interface PostgresError extends Error {
  readonly code?: string;
  readonly constraint?: string;
}
