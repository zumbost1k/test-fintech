import { createHash } from 'node:crypto';

import type { JsonObject, JsonValue } from '@/common/types/json.types';

const canonicalize = (value: JsonValue): JsonValue => {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nestedValue]) => [key, canonicalize(nestedValue)]),
    );
  }

  return value;
};

export const createRequestHash = (payload: JsonObject): string =>
  createHash('sha256').update(JSON.stringify(canonicalize(payload))).digest('hex');
