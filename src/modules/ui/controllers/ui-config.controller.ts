import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

import { UiConfigService } from '@/modules/ui/services/ui-config.service';
import type { UiRuntimeConfigResponse } from '@/modules/ui/types/ui-config.types';

@ApiExcludeController()
@Controller('ui/api')
export class UiConfigController {
  constructor(private readonly uiConfigService: UiConfigService) {}

  @Get('config')
  @Header('Cache-Control', 'no-store')
  getRuntimeConfig(): UiRuntimeConfigResponse {
    return this.uiConfigService.getRuntimeConfig();
  }
}
