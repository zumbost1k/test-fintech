import 'dotenv/config';
import 'tsconfig-paths/register';

import { JwtService } from '@nestjs/jwt';

import { validateEnvironment } from '@/config/environment.validation';
import {
  CAPACITY_READ_SCOPE,
  CAPACITY_WRITE_SCOPE,
} from '@/modules/auth/types/auth.constants';
import { DEV_TOKEN_SUBJECT, DEV_TOKEN_TTL } from './config/dev-token.constants';

const environment = validateEnvironment(process.env);
const jwt = new JwtService({
  secret: environment.JWT_SECRET,
  signOptions: {
    audience: environment.JWT_AUDIENCE,
    expiresIn: DEV_TOKEN_TTL,
    issuer: environment.JWT_ISSUER,
  },
});

process.stdout.write(
  `${jwt.sign({
    scope: [CAPACITY_READ_SCOPE, CAPACITY_WRITE_SCOPE].join(' '),
    sub: DEV_TOKEN_SUBJECT,
  })}\n`,
);
