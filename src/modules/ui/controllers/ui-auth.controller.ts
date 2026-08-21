import { Controller, Header, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

import { UiAuthService } from '@/modules/ui/services/ui-auth.service';
import type { LocalUiSessionResponse } from '@/modules/ui/types/ui-auth.types';

@ApiExcludeController()
@Controller('ui/api')
export class UiAuthController {
  constructor(private readonly uiAuthService: UiAuthService) {}

  @Post('session')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  createLocalSession(): LocalUiSessionResponse {
    return this.uiAuthService.createLocalSession();
  }
}
