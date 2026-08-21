import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import type { AppEnvironment } from '@/config/environment.types';
import type { AuthenticatedUser, JwtPayload } from '@/modules/auth/types/auth.types';
import { parseScopes } from '@/modules/auth/utils/scope.util';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService<AppEnvironment, true>) {
    super({
      audience: config.get('JWT_AUDIENCE', { infer: true }),
      issuer: config.get('JWT_ISSUER', { infer: true }),
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get('JWT_SECRET', { infer: true }),
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
      throw new UnauthorizedException('JWT subject is required');
    }

    return { scopes: parseScopes(payload.scope), subject: payload.sub };
  }
}
