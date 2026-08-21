import { Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { UiConfigService } from './ui-config.service';
import {
  LOCAL_UI_SESSION_SCOPES,
  LOCAL_UI_SESSION_SUBJECT,
  LOCAL_UI_SESSION_TTL_SECONDS,
} from '@/modules/ui/types/ui.constants';
import type { LocalUiSessionResponse } from '@/modules/ui/types/ui-auth.types';

@Injectable()
export class UiAuthService {
  constructor(
    private readonly uiConfigService: UiConfigService,
    private readonly jwtService: JwtService,
  ) {}

  createLocalSession(): LocalUiSessionResponse {
    if (!this.uiConfigService.isLocalAuthEnabled()) {
      throw new NotFoundException('Local UI authentication is disabled');
    }

    return {
      accessToken: this.jwtService.sign(
        { scope: LOCAL_UI_SESSION_SCOPES.join(' '), sub: LOCAL_UI_SESSION_SUBJECT },
        { expiresIn: LOCAL_UI_SESSION_TTL_SECONDS },
      ),
      expiresInSeconds: LOCAL_UI_SESSION_TTL_SECONDS,
      tokenType: 'Bearer',
    };
  }
}
