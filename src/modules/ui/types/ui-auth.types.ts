export interface LocalUiSessionResponse {
  readonly accessToken: string;
  readonly expiresInSeconds: number;
  readonly tokenType: 'Bearer';
}

export interface LocalUiJwtPayload {
  readonly scope: string;
  readonly sub: string;
}
