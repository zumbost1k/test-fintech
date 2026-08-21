import 'dotenv/config';
import 'tsconfig-paths/register';

import { JwtService } from '@nestjs/jwt';

import { getErrorMessage } from '@/common/utils/error.util';
import { validateEnvironment } from '@/config/environment.validation';
import { CAPACITY_READ_SCOPE, CAPACITY_WRITE_SCOPE } from '@/modules/auth/types/auth.constants';
import { DEV_TOKEN_SUBJECT, DEV_TOKEN_TTL } from './config/dev-token.constants';

const generateToken = (): string => {
  const environment = validateEnvironment(process.env);
  const jwt = new JwtService({
    secret: environment.JWT_SECRET,
    signOptions: {
      audience: environment.JWT_AUDIENCE,
      expiresIn: DEV_TOKEN_TTL,
      issuer: environment.JWT_ISSUER,
    },
  });

  return jwt.sign({
    scope: [CAPACITY_READ_SCOPE, CAPACITY_WRITE_SCOPE].join(' '),
    sub: DEV_TOKEN_SUBJECT,
  });
};

const main = (): void => {
  try {
    process.stdout.write(`${generateToken()}\n`);
  } catch (error: unknown) {
    process.stderr.write(`Development token generation failed: ${getErrorMessage(error)}\n`);
    process.exitCode = 1;
  }
};

main();
