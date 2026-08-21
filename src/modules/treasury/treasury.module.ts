import { Module } from '@nestjs/common';

import { ReconciliationModule } from '@/modules/reconciliation/reconciliation.module';
import { TreasuryConsumerService } from './services/treasury-consumer.service';

@Module({
  imports: [ReconciliationModule],
  providers: [TreasuryConsumerService],
})
export class TreasuryModule {}
