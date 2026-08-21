import { Module } from '@nestjs/common';

import { AuthModule } from '@/modules/auth/auth.module';
import { UiAuthController } from './controllers/ui-auth.controller';
import { UiConfigController } from './controllers/ui-config.controller';
import { UiAuthService } from './services/ui-auth.service';
import { UiConfigService } from './services/ui-config.service';

@Module({
  imports: [AuthModule],
  controllers: [UiAuthController, UiConfigController],
  providers: [UiAuthService, UiConfigService],
})
export class UiModule {}
