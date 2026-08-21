import {
  readBoolean,
  readCsv,
  readNodeEnvironment,
  readPositiveInteger,
  readString,
  readUuid,
} from '@/config/environment.readers';
import type { AppEnvironment, EnvironmentInput } from '@/config/environment.types';

export const validateEnvironment = (config: EnvironmentInput): AppEnvironment => {
  const nodeEnvironment = readNodeEnvironment(config);
  const jwtSecret = readString(config, 'JWT_SECRET');

  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters');
  }

  return {
    DATABASE_URL: readString(config, 'DATABASE_URL'),
    DEFAULT_PROGRAM_ID: readUuid(config, 'DEFAULT_PROGRAM_ID'),
    JWT_AUDIENCE: readString(config, 'JWT_AUDIENCE'),
    JWT_ISSUER: readString(config, 'JWT_ISSUER'),
    JWT_SECRET: jwtSecret,
    KAFKA_BROKERS: readCsv(config, 'KAFKA_BROKERS'),
    KAFKA_CLIENT_ID: readString(config, 'KAFKA_CLIENT_ID'),
    KAFKA_DLQ_TOPIC: readString(config, 'KAFKA_DLQ_TOPIC'),
    KAFKA_ENABLED: readBoolean(config, 'KAFKA_ENABLED'),
    KAFKA_GROUP_ID: readString(config, 'KAFKA_GROUP_ID'),
    KAFKA_OUTBOX_TOPIC: readString(config, 'KAFKA_OUTBOX_TOPIC'),
    KAFKA_TREASURY_TOPIC: readString(config, 'KAFKA_TREASURY_TOPIC'),
    LOCAL_UI_DEV_AUTH: readBoolean(config, 'LOCAL_UI_DEV_AUTH'),
    NODE_ENV: nodeEnvironment,
    OUTBOX_POLL_INTERVAL_MS: readPositiveInteger(config, 'OUTBOX_POLL_INTERVAL_MS'),
    PORT: readPositiveInteger(config, 'PORT'),
    RATE_LIMIT_MAX: readPositiveInteger(config, 'RATE_LIMIT_MAX'),
    RATE_LIMIT_WINDOW_SECONDS: readPositiveInteger(config, 'RATE_LIMIT_WINDOW_SECONDS'),
    REDIS_ENABLED: readBoolean(config, 'REDIS_ENABLED'),
    REDIS_URL: readString(config, 'REDIS_URL'),
  };
};
