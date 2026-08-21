import { Module } from '@nestjs/common';

import { IdempotencyService } from './services/idempotency.service';

@Module({
  providers: [IdempotencyService],
  exports: [IdempotencyService],
})
export class IdempotencyModule {}
