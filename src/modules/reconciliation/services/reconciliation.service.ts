import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import {
  CapacityLedgerEntity,
  FinancingProgramEntity,
  ProcessedKafkaEventEntity,
  ReconciliationRunEntity,
} from '@/infrastructure/database/entities';
import type { KafkaMessageMetadata } from '@/infrastructure/kafka/types/kafka.types';
import { MoneyService } from '@/modules/capacity/services/money.service';
import { LedgerEntrySource, LedgerEntryType } from '@/modules/ledger/types/ledger.enums';
import { MetricsService } from '@/modules/metrics/metrics.service';
import { OutboxService } from '@/modules/outbox/services/outbox.service';
import { OutboxEventType } from '@/modules/outbox/types/outbox.enums';
import type {
  LocalDeltaRow,
  ReconciliationResult,
  TreasuryCapacitySnapshotMessage,
} from '@/modules/reconciliation/types/reconciliation.types';

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly moneyService: MoneyService,
    private readonly outboxService: OutboxService,
    private readonly metrics: MetricsService,
  ) {}

  async applySnapshot(
    message: TreasuryCapacitySnapshotMessage,
    metadata: KafkaMessageMetadata,
  ): Promise<ReconciliationResult> {
    const stopTimer = this.metrics.startTimer('reconciliation');

    try {
      const result = await this.dataSource.transaction((manager) =>
        this.applyInTransaction(manager, message, metadata),
      );
      this.metrics.recordOperation('reconciliation', result === 'applied' ? 'success' : result);

      if (result === 'applied') {
        this.metrics.recordReconciliation(new Date(message.asOf));
      }

      return result;
    } catch (error: unknown) {
      this.metrics.recordOperation(
        'reconciliation',
        error instanceof ConflictException ? 'conflict' : 'error',
      );
      throw error;
    } finally {
      stopTimer();
    }
  }

  private async applyInTransaction(
    manager: EntityManager,
    message: TreasuryCapacitySnapshotMessage,
    metadata: KafkaMessageMetadata,
  ): Promise<ReconciliationResult> {
    const sourceVersion = BigInt(message.sourceVersion);
    const includedProgramVersion = BigInt(message.includedProgramVersion);
    const claimed = await this.claimEvent(manager, message, metadata, sourceVersion);

    if (!claimed) {
      return 'duplicate';
    }

    const totalLimit = this.moneyService.parseNonNegativeAmount(
      message.totalLimit,
      message.currency,
    );
    const snapshotReserved = this.moneyService.parseNonNegativeAmount(
      message.reservedAmount,
      message.currency,
    );
    let program = await manager.getRepository(FinancingProgramEntity).findOne({
      where: { id: message.programId },
      lock: { mode: 'pessimistic_write' },
    });

    if (program !== null && program.lastTreasuryVersion !== null) {
      if (sourceVersion <= program.lastTreasuryVersion) {
        return 'stale';
      }
    }

    if (program !== null && program.currency !== message.currency && program.reservedAmountMinor > 0n) {
      throw new ConflictException('A program with active reservations cannot change currency');
    }

    if (program !== null && includedProgramVersion > program.version) {
      throw new ConflictException('Snapshot references a future local program version');
    }

    const localDelta =
      program === null
        ? 0n
        : await this.readLocalDelta(manager, program.id, includedProgramVersion);
    const reconciledReservedMinor = snapshotReserved.amountMinor + localDelta;

    if (reconciledReservedMinor < 0n) {
      throw new ConflictException('Reconciliation would produce a negative reserved amount');
    }

    const previousReservedMinor = program?.reservedAmountMinor ?? 0n;
    const nextVersion = (program?.version ?? 0n) + 1n;

    if (program === null) {
      program = manager.getRepository(FinancingProgramEntity).create({
        id: message.programId,
        currency: message.currency,
        totalLimitMinor: totalLimit.amountMinor,
        reservedAmountMinor: reconciledReservedMinor,
        version: nextVersion,
        lastTreasuryVersion: sourceVersion,
      });
    } else {
      program.currency = message.currency;
      program.totalLimitMinor = totalLimit.amountMinor;
      program.reservedAmountMinor = reconciledReservedMinor;
      program.version = nextVersion;
      program.lastTreasuryVersion = sourceVersion;
    }

    program = await manager.getRepository(FinancingProgramEntity).save(program);
    await manager.getRepository(CapacityLedgerEntity).save(
      manager.getRepository(CapacityLedgerEntity).create({
        programId: program.id,
        reservationId: null,
        type: LedgerEntryType.Reconciliation,
        source: LedgerEntrySource.Treasury,
        amountMinor: reconciledReservedMinor - previousReservedMinor,
        currency: program.currency,
        programVersion: program.version,
        actorId: null,
        metadata: {
          eventId: message.eventId,
          includedProgramVersion: message.includedProgramVersion,
          sourceVersion: message.sourceVersion,
        },
      }),
    );
    await manager.getRepository(ReconciliationRunEntity).save(
      manager.getRepository(ReconciliationRunEntity).create({
        eventId: message.eventId,
        programId: program.id,
        sourceVersion,
        includedProgramVersion,
        previousReservedMinor,
        reconciledReservedMinor,
        localDeltaMinor: localDelta,
      }),
    );
    await this.outboxService.enqueue({
      aggregateId: program.id,
      eventType: OutboxEventType.ProgramReconciled,
      manager,
      payload: this.toOutboxPayload(message, program.version, localDelta),
    });

    return 'applied';
  }

  private async claimEvent(
    manager: EntityManager,
    message: TreasuryCapacitySnapshotMessage,
    metadata: KafkaMessageMetadata,
    sourceVersion: bigint,
  ): Promise<boolean> {
    const result = await manager
      .getRepository(ProcessedKafkaEventEntity)
      .createQueryBuilder()
      .insert()
      .values({
        eventId: message.eventId,
        topic: metadata.topic,
        partition: metadata.partition,
        offset: metadata.offset,
        sourceVersion,
      })
      .orIgnore()
      .returning(['event_id'])
      .execute();

    const returnedRows: unknown = result.raw;
    return Array.isArray(returnedRows) && returnedRows.length > 0;
  }

  private async readLocalDelta(
    manager: EntityManager,
    programId: string,
    includedProgramVersion: bigint,
  ): Promise<bigint> {
    const row = await manager
      .getRepository(CapacityLedgerEntity)
      .createQueryBuilder('ledger')
      .select('COALESCE(SUM(ledger.amountMinor), 0)', 'amount')
      .where('ledger.programId = :programId', { programId })
      .andWhere('ledger.source = :source', { source: LedgerEntrySource.Api })
      .andWhere('ledger.programVersion > :includedProgramVersion', {
        includedProgramVersion: includedProgramVersion.toString(),
      })
      .getRawOne<LocalDeltaRow>();

    return BigInt(row?.amount ?? '0');
  }

  private toOutboxPayload(
    message: TreasuryCapacitySnapshotMessage,
    programVersion: bigint,
    localDelta: bigint,
  ): JsonObject {
    return {
      eventId: message.eventId,
      programId: message.programId,
      sourceVersion: message.sourceVersion,
      includedProgramVersion: message.includedProgramVersion,
      localDeltaMinor: localDelta.toString(),
      programVersion: programVersion.toString(),
    };
  }
}
