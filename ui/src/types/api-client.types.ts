export type ResponseGuard<T> = (value: unknown) => value is T;
