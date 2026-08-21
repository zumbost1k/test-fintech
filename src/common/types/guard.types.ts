export type TypeGuard<T> = (value: unknown) => value is T;
export type UnknownRecord = Record<string, unknown>;
