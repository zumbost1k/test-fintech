import type { EntityManager } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import type { OutboxEventType } from './outbox.enums';

export interface EnqueueOutboxEventCommand {
  readonly aggregateId: string;
  readonly eventType: OutboxEventType;
  readonly manager: EntityManager;
  readonly payload: JsonObject;
}
