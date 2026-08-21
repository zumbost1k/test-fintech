import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import type { CurrencyCode } from '@/modules/capacity/types/currency.types';
import {
  LedgerEntrySource,
  LedgerEntryType,
} from '@/modules/ledger/types/ledger.enums';
import { bigintTransformer } from '@/infrastructure/database/bigint.transformer';

@Entity({ name: 'capacity_ledger' })
@Index('IDX_ledger_program_version', ['programId', 'programVersion'])
@Index('IDX_ledger_reservation', ['reservationId'])
export class CapacityLedgerEntity {
  @PrimaryGeneratedColumn('uuid')
  declare id: string;

  @Column({ name: 'program_id', type: 'uuid' })
  declare programId: string;

  @Column({ name: 'reservation_id', type: 'uuid', nullable: true })
  declare reservationId: string | null;

  @Column({ type: 'enum', enum: LedgerEntryType })
  declare type: LedgerEntryType;

  @Column({ type: 'enum', enum: LedgerEntrySource })
  declare source: LedgerEntrySource;

  @Column({ name: 'amount_minor', type: 'bigint', transformer: bigintTransformer })
  declare amountMinor: bigint;

  @Column({ type: 'varchar', length: 3 })
  declare currency: CurrencyCode;

  @Column({ name: 'program_version', type: 'bigint', transformer: bigintTransformer })
  declare programVersion: bigint;

  @Column({ name: 'actor_id', type: 'varchar', length: 128, nullable: true })
  declare actorId: string | null;

  @Column({ type: 'jsonb', default: {} })
  declare metadata: JsonObject;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;
}
