import { Module } from '@nestjs/common';

import { OutboxPublisherService } from './services/outbox-publisher.service';
import { OutboxService } from './services/outbox.service';

@Module({
  providers: [OutboxPublisherService, OutboxService],
  exports: [OutboxService],
})
export class OutboxModule {}
