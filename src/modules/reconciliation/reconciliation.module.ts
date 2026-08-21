import { Module } from '@nestjs/common';

import { CapacityModule } from '@/modules/capacity/capacity.module';
import { OutboxModule } from '@/modules/outbox/outbox.module';
import { ReconciliationService } from './services/reconciliation.service';

@Module({
  imports: [CapacityModule, OutboxModule],
  providers: [ReconciliationService],
  exports: [ReconciliationService],
})
export class ReconciliationModule {}
