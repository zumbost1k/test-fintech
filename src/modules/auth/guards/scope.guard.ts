import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { REQUIRED_SCOPES_METADATA_KEY } from '@/modules/auth/types/auth.constants';
import type { AuthenticatedRequest, CapacityScope } from '@/modules/auth/types/auth.types';

@Injectable()
export class ScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredScopes = this.reflector.getAllAndOverride<CapacityScope[]>(
      REQUIRED_SCOPES_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredScopes === undefined || requiredScopes.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const hasAllScopes = requiredScopes.every((scope) => request.user.scopes.has(scope));

    if (!hasAllScopes) {
      throw new ForbiddenException(`Required scope: ${requiredScopes.join(' ')}`);
    }

    return true;
  }
}
