import 'dotenv/config';

import { readBoolean, readString, readUuid } from '@/config/environment.readers';

export const TEST_CONFIG = {
  jwtAudience: readString(process.env, 'JWT_AUDIENCE'),
  jwtIssuer: readString(process.env, 'JWT_ISSUER'),
  jwtSecret: readString(process.env, 'JWT_SECRET'),
  localUiDevAuth: readBoolean(process.env, 'LOCAL_UI_DEV_AUTH'),
  programId: readUuid(process.env, 'DEFAULT_PROGRAM_ID'),
} as const;
