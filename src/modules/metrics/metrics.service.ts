import { Injectable, OnModuleDestroy } from '@nestjs/common';
import {
  collectDefaultMetrics,
  Counter,
  Gauge,
  Histogram,
  Registry,
} from 'prom-client';

import type { CapacityOperation, CapacityOperationResult } from './metrics.types';

@Injectable()
export class MetricsService implements OnModuleDestroy {
  private readonly registry = new Registry();
  private readonly operations = new Counter<'operation' | 'result'>({
    name: 'capacity_operations_total',
    help: 'Completed capacity operations by type and result',
    labelNames: ['operation', 'result'],
    registers: [this.registry],
  });
  private readonly operationDuration = new Histogram<'operation'>({
    name: 'capacity_operation_duration_seconds',
    help: 'Capacity operation latency',
    labelNames: ['operation'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
    registers: [this.registry],
  });
  private readonly reconciliationAge = new Gauge({
    name: 'capacity_last_reconciliation_timestamp_seconds',
    help: 'Unix timestamp of the last applied treasury reconciliation',
    registers: [this.registry],
  });
  private readonly dlqMessages = new Counter({
    name: 'capacity_treasury_dlq_messages_total',
    help: 'Treasury messages sent to the dead-letter topic',
    registers: [this.registry],
  });

  constructor() {
    collectDefaultMetrics({ register: this.registry });
  }

  onModuleDestroy(): void {
    this.registry.clear();
  }

  startTimer(operation: CapacityOperation): () => void {
    return this.operationDuration.startTimer({ operation });
  }

  recordOperation(operation: CapacityOperation, result: CapacityOperationResult): void {
    this.operations.inc({ operation, result });
  }

  recordReconciliation(timestamp = new Date()): void {
    this.reconciliationAge.set(timestamp.getTime() / 1000);
  }

  recordDlqMessage(): void {
    this.dlqMessages.inc();
  }

  async render(): Promise<string> {
    return this.registry.metrics();
  }
}
