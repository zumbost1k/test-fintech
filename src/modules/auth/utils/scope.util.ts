import type { JwtPayload } from '@/modules/auth/types/auth.types';

export const parseScopes = (scope: JwtPayload['scope']): ReadonlySet<string> => {
  if (Array.isArray(scope)) {
    return new Set(scope.filter((value): value is string => typeof value === 'string'));
  }

  if (typeof scope === 'string') {
    return new Set(scope.split(' ').filter(Boolean));
  }

  return new Set();
};
