import type { Request } from 'express';

export type CapacityScope = 'capacity:read' | 'capacity:write';

export interface JwtPayload {
  readonly aud?: string | string[];
  readonly exp?: number;
  readonly iat?: number;
  readonly iss?: string;
  readonly scope?: string | string[];
  readonly sub?: string;
}

export interface AuthenticatedUser {
  readonly scopes: ReadonlySet<string>;
  readonly subject: string;
}

export interface AuthenticatedRequest extends Request {
  readonly user: AuthenticatedUser;
}
