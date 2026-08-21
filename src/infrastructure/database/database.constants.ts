import {
  CapacityLedgerEntity,
  FinancingProgramEntity,
  FxRateEntity,
  IdempotencyRecordEntity,
  InvoiceReservationEntity,
  OutboxEventEntity,
  ProcessedKafkaEventEntity,
  ReconciliationRunEntity,
} from './entities';

export const DATABASE_ENTITIES = [
  CapacityLedgerEntity,
  FinancingProgramEntity,
  FxRateEntity,
  IdempotencyRecordEntity,
  InvoiceReservationEntity,
  OutboxEventEntity,
  ProcessedKafkaEventEntity,
  ReconciliationRunEntity,
];
