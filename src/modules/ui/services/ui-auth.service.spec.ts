import { NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { TEST_CONFIG } from '../../../../test/config/test.config';
import type { LocalUiJwtPayload } from '@/modules/ui/types/ui-auth.types';
import {
  LOCAL_UI_SESSION_SCOPES,
  LOCAL_UI_SESSION_SUBJECT,
  LOCAL_UI_SESSION_TTL_SECONDS,
} from '@/modules/ui/types/ui.constants';
import { UiAuthService } from './ui-auth.service';
import type { UiConfigService } from './ui-config.service';

const createUiConfig = (enabled: boolean): UiConfigService =>
  ({ isLocalAuthEnabled: jest.fn().mockReturnValue(enabled) }) as unknown as UiConfigService;

describe('UiAuthService', () => {
  const jwtService = new JwtService({
    secret: TEST_CONFIG.jwtSecret,
    signOptions: {
      audience: TEST_CONFIG.jwtAudience,
      issuer: TEST_CONFIG.jwtIssuer,
    },
  });

  it('creates a scoped local session when explicitly enabled', () => {
    const service = new UiAuthService(createUiConfig(true), jwtService);
    const session = service.createLocalSession();
    const payload = jwtService.verify<LocalUiJwtPayload>(session.accessToken);

    expect(session.expiresInSeconds).toBe(LOCAL_UI_SESSION_TTL_SECONDS);
    expect(session.tokenType).toBe('Bearer');
    expect(payload.sub).toBe(LOCAL_UI_SESSION_SUBJECT);
    expect(payload.scope).toBe(LOCAL_UI_SESSION_SCOPES.join(' '));
  });

  it('does not expose local authentication by default', () => {
    const service = new UiAuthService(createUiConfig(false), jwtService);

    expect(() => service.createLocalSession()).toThrow(NotFoundException);
  });
});
