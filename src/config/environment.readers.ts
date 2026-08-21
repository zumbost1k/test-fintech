import { UUID_STRING_PATTERN } from '@/common/constants/validation.constants';
import type {
  EnvironmentInput,
  EnvironmentVariableName,
  NodeEnvironment,
} from '@/config/environment.types';

export const readString = (
  config: EnvironmentInput,
  key: EnvironmentVariableName,
): string => {
  const value = config[key];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Environment variable ${key} must be a non-empty string`);
  }

  return value.trim();
};

export const readPositiveInteger = (
  config: EnvironmentInput,
  key: EnvironmentVariableName,
): number => {
  const rawValue = config[key];
  const value = typeof rawValue === 'number' ? rawValue : Number(rawValue);

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`Environment variable ${key} must be a positive integer`);
  }

  return value;
};

export const readBoolean = (
  config: EnvironmentInput,
  key: EnvironmentVariableName,
): boolean => {
  const rawValue = config[key];

  if (typeof rawValue === 'boolean') {
    return rawValue;
  }

  if (rawValue === 'true' || rawValue === '1') {
    return true;
  }

  if (rawValue === 'false' || rawValue === '0') {
    return false;
  }

  throw new Error(`Environment variable ${key} must be a boolean`);
};

export const readCsv = (
  config: EnvironmentInput,
  key: EnvironmentVariableName,
): string[] => {
  const values = readString(config, key)
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (values.length === 0) {
    throw new Error(`Environment variable ${key} must contain at least one value`);
  }

  return values;
};

export const readNodeEnvironment = (config: EnvironmentInput): NodeEnvironment => {
  const value = readString(config, 'NODE_ENV');

  if (value !== 'development' && value !== 'production' && value !== 'test') {
    throw new Error('NODE_ENV must be development, production, or test');
  }

  return value;
};

export const readUuid = (
  config: EnvironmentInput,
  key: EnvironmentVariableName,
): string => {
  const value = readString(config, key);

  if (!UUID_STRING_PATTERN.test(value)) {
    throw new Error(`Environment variable ${key} must be a UUID`);
  }

  return value;
};
