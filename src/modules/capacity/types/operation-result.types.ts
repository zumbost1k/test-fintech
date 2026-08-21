export interface OperationResult<TResponse> {
  readonly replayed: boolean;
  readonly response: TResponse;
}
