import type { ValueTransformer } from 'typeorm';

export const bigintTransformer: ValueTransformer = {
  from: (value: string | null): bigint | null => (value === null ? null : BigInt(value)),
  to: (value: bigint | null): string | null => (value === null ? null : value.toString()),
};
