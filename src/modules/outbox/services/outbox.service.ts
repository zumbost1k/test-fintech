import { Injectable } from '@nestjs/common';

import { OutboxEventEntity } from '@/infrastructure/database/entities';
import type { EnqueueOutboxEventCommand } from '@/modules/outbox/types/outbox.types';

@Injectable()
export class OutboxService {
  async enqueue(command: EnqueueOutboxEventCommand): Promise<void> {
    const repository = command.manager.getRepository(OutboxEventEntity);
    const event = repository.create({
      aggregateId: command.aggregateId,
      eventType: command.eventType,
      payload: command.payload,
      attempts: 0,
      publishedAt: null,
    });

    await repository.save(event);
  }
}
