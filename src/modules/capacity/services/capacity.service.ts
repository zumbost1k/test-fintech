import {
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import { isPostgresUniqueViolation } from '@/common/utils/postgres-error.util';
import { createRequestHash } from '@/common/utils/request-hash.util';
import {
  CapacityLedgerEntity,
  FinancingProgramEntity,
  InvoiceReservationEntity,
} from '@/infrastructure/database/entities';
import { FxRateService } from '@/modules/fx/services/fx-rate.service';
import { IdempotencyService } from '@/modules/idempotency/services/idempotency.service';
import { IdempotencyOperation } from '@/modules/idempotency/types/idempotency.enums';
import { LedgerEntrySource, LedgerEntryType } from '@/modules/ledger/types/ledger.enums';
import { MetricsService } from '@/modules/metrics/metrics.service';
import { OutboxService } from '@/modules/outbox/services/outbox.service';
import { OutboxEventType } from '@/modules/outbox/types/outbox.enums';
import { ReservationStatus } from '@/modules/capacity/types/capacity.enums';
import type {
  CapacitySnapshotResponse,
  ReleaseResponse,
  ReservationResponse,
} from '@/modules/capacity/types/capacity-api.types';
import type {
  ReleaseInvoiceCommand,
  ReserveInvoiceCommand,
} from '@/modules/capacity/types/capacity-command.types';
import {
  isReleaseResponse,
  isReservationResponse,
} from '@/modules/capacity/types/capacity-response.guards';
import type { Money } from '@/modules/capacity/types/money.types';
import type { OperationResult } from '@/modules/capacity/types/operation-result.types';
import { CapacityMapperService } from './capacity-mapper.service';
import { MoneyService } from './money.service';
import { ProgramBalanceService } from './program-balance.service';

@Injectable()
export class CapacityService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly moneyService: MoneyService,
    private readonly fxRateService: FxRateService,
    private readonly idempotencyService: IdempotencyService,
    private readonly balanceService: ProgramBalanceService,
    private readonly mapper: CapacityMapperService,
    private readonly outboxService: OutboxService,
    private readonly metrics: MetricsService,
  ) {}

  async getCapacity(programId: string): Promise<CapacitySnapshotResponse> {
    const program = await this.dataSource.getRepository(FinancingProgramEntity).findOneBy({
      id: programId,
    });

    if (program === null) {
      throw new NotFoundException(`Financing program ${programId} was not found`);
    }

    return this.mapper.toSnapshot(program);
  }

  async reserve(command: ReserveInvoiceCommand): Promise<ReservationResponse> {
    const stopTimer = this.metrics.startTimer('reservation');
    const requestHash = createRequestHash({
      amount: command.amount,
      currency: command.currency,
      invoiceId: command.invoiceId,
      programId: command.programId,
    });

    try {
      const result = await this.dataSource.transaction((manager) =>
        this.reserveInTransaction(manager, command, requestHash),
      );
      this.metrics.recordOperation('reservation', result.replayed ? 'duplicate' : 'success');
      return result.response;
    } catch (error: unknown) {
      if (isPostgresUniqueViolation(error, 'UQ_reservation_program_invoice')) {
        this.metrics.recordOperation('reservation', 'conflict');
        throw new ConflictException('The invoice is already reserved in this program');
      }

      this.metrics.recordOperation('reservation', error instanceof ConflictException ? 'conflict' : 'error');
      throw error;
    } finally {
      stopTimer();
    }
  }

  async release(command: ReleaseInvoiceCommand): Promise<ReleaseResponse> {
    const stopTimer = this.metrics.startTimer('release');
    const requestHash = createRequestHash({
      amount: command.amount ?? null,
      invoiceId: command.invoiceId,
      programId: command.programId,
    });

    try {
      const result = await this.dataSource.transaction((manager) =>
        this.releaseInTransaction(manager, command, requestHash),
      );
      this.metrics.recordOperation('release', result.replayed ? 'duplicate' : 'success');
      return result.response;
    } catch (error: unknown) {
      this.metrics.recordOperation('release', error instanceof ConflictException ? 'conflict' : 'error');
      throw error;
    } finally {
      stopTimer();
    }
  }

  private async reserveInTransaction(
    manager: EntityManager,
    command: ReserveInvoiceCommand,
    requestHash: string,
  ): Promise<OperationResult<ReservationResponse>> {
    const claim = await this.idempotencyService.claim({
      guard: isReservationResponse,
      key: command.idempotencyKey,
      manager,
      operation: IdempotencyOperation.Reservation,
      requestHash,
    });

    if (claim.kind === 'replay') {
      return { replayed: true, response: claim.response };
    }

    const program = await manager.getRepository(FinancingProgramEntity).findOneBy({
      id: command.programId,
    });

    if (program === null) {
      throw new NotFoundException(`Financing program ${command.programId} was not found`);
    }

    const originalAmount = this.moneyService.parsePositiveAmount(command.amount, command.currency);
    const fxRate = await this.fxRateService.resolve(
      manager,
      originalAmount.currency,
      program.currency,
    );
    const programAmount = this.moneyService.convert(
      originalAmount,
      program.currency,
      fxRate.scaledRate,
    );

    if (programAmount.amountMinor === 0n) {
      throw new UnprocessableEntityException('Converted reservation amount rounds to zero');
    }

    const updatedProgram = await this.balanceService.reserve(
      manager,
      program.id,
      programAmount.amountMinor,
    );
    const reservationRepository = manager.getRepository(InvoiceReservationEntity);
    const reservation = await reservationRepository.save(
      reservationRepository.create({
        programId: program.id,
        invoiceId: command.invoiceId,
        originalCurrency: originalAmount.currency,
        originalAmountMinor: originalAmount.amountMinor,
        releasedOriginalAmountMinor: 0n,
        programCurrency: program.currency,
        programAmountMinor: programAmount.amountMinor,
        releasedProgramAmountMinor: 0n,
        fxRateId: fxRate.id,
        fxRate: fxRate.rate,
        status: ReservationStatus.Active,
        createdBy: command.actorId,
      }),
    );

    await this.appendLedgerEntry(
      manager,
      reservation,
      updatedProgram,
      LedgerEntryType.Reservation,
      programAmount.amountMinor,
      command.actorId,
    );

    const response: ReservationResponse = {
      reservationId: reservation.id,
      programId: program.id,
      invoiceId: reservation.invoiceId,
      originalAmount: this.moneyService.format(originalAmount),
      reservedAmount: this.moneyService.format(programAmount),
      fxRate: { id: fxRate.id, rate: fxRate.rate },
      status: reservation.status,
      capacity: this.mapper.toSnapshot(updatedProgram),
    };

    await this.outboxService.enqueue({
      aggregateId: reservation.id,
      eventType: OutboxEventType.InvoiceReserved,
      manager,
      payload: this.reservationEventPayload(response),
    });
    await this.idempotencyService.complete({
      key: command.idempotencyKey,
      manager,
      operation: IdempotencyOperation.Reservation,
      response,
      statusCode: HttpStatus.CREATED,
    });

    return { replayed: false, response };
  }

  private async releaseInTransaction(
    manager: EntityManager,
    command: ReleaseInvoiceCommand,
    requestHash: string,
  ): Promise<OperationResult<ReleaseResponse>> {
    const claim = await this.idempotencyService.claim({
      guard: isReleaseResponse,
      key: command.idempotencyKey,
      manager,
      operation: IdempotencyOperation.Release,
      requestHash,
    });

    if (claim.kind === 'replay') {
      return { replayed: true, response: claim.response };
    }

    const repository = manager.getRepository(InvoiceReservationEntity);
    const reservation = await repository.findOne({
      where: { programId: command.programId, invoiceId: command.invoiceId },
      lock: { mode: 'pessimistic_write' },
    });

    if (reservation === null) {
      throw new NotFoundException(`Reservation for invoice ${command.invoiceId} was not found`);
    }

    const outstandingOriginalMinor =
      reservation.originalAmountMinor - reservation.releasedOriginalAmountMinor;

    if (outstandingOriginalMinor === 0n) {
      throw new ConflictException('The invoice reservation is already fully released');
    }

    const releaseOriginal = this.resolveReleaseAmount(command, reservation, outstandingOriginalMinor);
    const newReleasedOriginalMinor =
      reservation.releasedOriginalAmountMinor + releaseOriginal.amountMinor;
    const isFullyReleased = newReleasedOriginalMinor === reservation.originalAmountMinor;
    const rate = this.moneyService.parseRate(reservation.fxRate);
    const newReleasedProgramMinor = isFullyReleased
      ? reservation.programAmountMinor
      : this.moneyService.convert(
          { amountMinor: newReleasedOriginalMinor, currency: reservation.originalCurrency },
          reservation.programCurrency,
          rate,
        ).amountMinor;
    const releasedProgramMinor =
      newReleasedProgramMinor - reservation.releasedProgramAmountMinor;

    const updatedProgram = await this.balanceService.release(
      manager,
      reservation.programId,
      releasedProgramMinor,
    );

    reservation.releasedOriginalAmountMinor = newReleasedOriginalMinor;
    reservation.releasedProgramAmountMinor = newReleasedProgramMinor;
    reservation.status = isFullyReleased
      ? ReservationStatus.Released
      : ReservationStatus.PartiallyReleased;
    await repository.save(reservation);

    await this.appendLedgerEntry(
      manager,
      reservation,
      updatedProgram,
      LedgerEntryType.Release,
      -releasedProgramMinor,
      command.actorId,
    );

    const response: ReleaseResponse = {
      reservationId: reservation.id,
      programId: reservation.programId,
      invoiceId: reservation.invoiceId,
      releasedAmount: this.moneyService.format(releaseOriginal),
      releasedProgramAmount: this.moneyService.format({
        amountMinor: releasedProgramMinor,
        currency: reservation.programCurrency,
      }),
      outstandingAmount: this.moneyService.format({
        amountMinor: reservation.originalAmountMinor - newReleasedOriginalMinor,
        currency: reservation.originalCurrency,
      }),
      outstandingProgramAmount: this.moneyService.format({
        amountMinor: reservation.programAmountMinor - newReleasedProgramMinor,
        currency: reservation.programCurrency,
      }),
      status: reservation.status,
      capacity: this.mapper.toSnapshot(updatedProgram),
    };

    await this.outboxService.enqueue({
      aggregateId: reservation.id,
      eventType: OutboxEventType.InvoiceReleased,
      manager,
      payload: this.releaseEventPayload(response),
    });
    await this.idempotencyService.complete({
      key: command.idempotencyKey,
      manager,
      operation: IdempotencyOperation.Release,
      response,
      statusCode: HttpStatus.OK,
    });

    return { replayed: false, response };
  }

  private resolveReleaseAmount(
    command: ReleaseInvoiceCommand,
    reservation: InvoiceReservationEntity,
    outstandingOriginalMinor: bigint,
  ): Money {
    if (command.amount === undefined) {
      return { amountMinor: outstandingOriginalMinor, currency: reservation.originalCurrency };
    }

    const amount = this.moneyService.parsePositiveAmount(
      command.amount,
      reservation.originalCurrency,
    );

    if (amount.amountMinor > outstandingOriginalMinor) {
      throw new ConflictException('Release amount exceeds the outstanding invoice amount');
    }

    return amount;
  }

  private async appendLedgerEntry(
    manager: EntityManager,
    reservation: InvoiceReservationEntity,
    program: FinancingProgramEntity,
    type: LedgerEntryType,
    amountMinor: bigint,
    actorId: string,
  ): Promise<void> {
    const repository = manager.getRepository(CapacityLedgerEntity);
    await repository.save(
      repository.create({
        programId: program.id,
        reservationId: reservation.id,
        type,
        source: LedgerEntrySource.Api,
        amountMinor,
        currency: program.currency,
        programVersion: program.version,
        actorId,
        metadata: { invoiceId: reservation.invoiceId },
      }),
    );
  }

  private reservationEventPayload(response: ReservationResponse): JsonObject {
    return {
      reservationId: response.reservationId,
      programId: response.programId,
      invoiceId: response.invoiceId,
      originalAmount: response.originalAmount.amount,
      originalCurrency: response.originalAmount.currency,
      reservedAmount: response.reservedAmount.amount,
      programCurrency: response.reservedAmount.currency,
      status: response.status,
      programVersion: response.capacity.version,
    };
  }

  private releaseEventPayload(response: ReleaseResponse): JsonObject {
    return {
      reservationId: response.reservationId,
      programId: response.programId,
      invoiceId: response.invoiceId,
      releasedAmount: response.releasedAmount.amount,
      originalCurrency: response.releasedAmount.currency,
      releasedProgramAmount: response.releasedProgramAmount.amount,
      programCurrency: response.releasedProgramAmount.currency,
      status: response.status,
      programVersion: response.capacity.version,
    };
  }
}
