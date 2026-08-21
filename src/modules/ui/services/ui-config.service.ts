import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { AppEnvironment } from '@/config/environment.types';
import { SUPPORTED_CURRENCIES } from '@/modules/capacity/types/currency.constants';
import type { UiRuntimeConfigResponse } from '@/modules/ui/types/ui-config.types';

@Injectable()
export class UiConfigService {
  private readonly runtimeConfig: UiRuntimeConfigResponse;

  constructor(config: ConfigService<AppEnvironment, true>) {
    this.runtimeConfig = {
      defaultProgramId: config.get('DEFAULT_PROGRAM_ID', { infer: true }),
      localAuthEnabled: config.get('LOCAL_UI_DEV_AUTH', { infer: true }),
      supportedCurrencies: SUPPORTED_CURRENCIES,
    };
  }

  getRuntimeConfig(): UiRuntimeConfigResponse {
    return this.runtimeConfig;
  }

  isLocalAuthEnabled(): boolean {
    return this.runtimeConfig.localAuthEnabled;
  }
}
