import type { JsonObject, JsonValue } from '@/common/types/json.types';

const isJsonValue = (value: unknown): value is JsonValue => {
  if (value === null || ['boolean', 'number', 'string'].includes(typeof value)) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }

  return (
    typeof value === 'object' &&
    Object.values(value as Record<string, unknown>).every(isJsonValue)
  );
};

const isJsonObject = (value: unknown): value is JsonObject =>
  value !== null &&
  !Array.isArray(value) &&
  typeof value === 'object' &&
  Object.values(value as Record<string, unknown>).every(isJsonValue);

export const toJsonObject = (value: unknown): JsonObject => {
  const serialized: unknown = JSON.parse(JSON.stringify(value));

  if (!isJsonObject(serialized)) {
    throw new TypeError('Value is not a JSON object');
  }

  return serialized;
};
