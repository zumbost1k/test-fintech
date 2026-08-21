export type NodeEnvironment = 'development' | 'production' | 'test';
export type EnvironmentInput = Record<string, unknown>;

export interface AppEnvironment {
  readonly NODE_ENV: NodeEnvironment;
  readonly PORT: number;
  readonly DATABASE_URL: string;
  readonly DEFAULT_PROGRAM_ID: string;
  readonly JWT_SECRET: string;
  readonly JWT_ISSUER: string;
  readonly JWT_AUDIENCE: string;
  readonly LOCAL_UI_DEV_AUTH: boolean;
  readonly KAFKA_ENABLED: boolean;
  readonly KAFKA_BROKERS: string[];
  readonly KAFKA_CLIENT_ID: string;
  readonly KAFKA_GROUP_ID: string;
  readonly KAFKA_TREASURY_TOPIC: string;
  readonly KAFKA_DLQ_TOPIC: string;
  readonly KAFKA_OUTBOX_TOPIC: string;
  readonly REDIS_ENABLED: boolean;
  readonly REDIS_URL: string;
  readonly RATE_LIMIT_MAX: number;
  readonly RATE_LIMIT_WINDOW_SECONDS: number;
  readonly OUTBOX_POLL_INTERVAL_MS: number;
}

export type EnvironmentVariableName = keyof AppEnvironment;
