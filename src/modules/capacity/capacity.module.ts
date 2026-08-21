import { Module } from '@nestjs/common';

import { AuthModule } from '@/modules/auth/auth.module';
import { FxRateService } from '@/modules/fx/services/fx-rate.service';
import { IdempotencyModule } from '@/modules/idempotency/idempotency.module';
import { OutboxModule } from '@/modules/outbox/outbox.module';
import { CapacityController } from './controllers/capacity.controller';
import { CapacityMapperService } from './services/capacity-mapper.service';
import { CapacityService } from './services/capacity.service';
import { MoneyService } from './services/money.service';
import { ProgramBalanceService } from './services/program-balance.service';

@Module({
  imports: [AuthModule, IdempotencyModule, OutboxModule],
  controllers: [CapacityController],
  providers: [
    CapacityMapperService,
    CapacityService,
    FxRateService,
    MoneyService,
    ProgramBalanceService,
  ],
  exports: [CapacityMapperService, MoneyService],
})
export class CapacityModule {}
