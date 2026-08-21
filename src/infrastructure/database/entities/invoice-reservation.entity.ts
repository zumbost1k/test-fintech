import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

import { ReservationStatus } from '@/modules/capacity/types/capacity.enums';
import type { CurrencyCode } from '@/modules/capacity/types/currency.types';
import { bigintTransformer } from '@/infrastructure/database/bigint.transformer';

@Entity({ name: 'invoice_reservations' })
@Unique('UQ_reservation_program_invoice', ['programId', 'invoiceId'])
@Index('IDX_reservation_program_status', ['programId', 'status'])
@Check(
  'CHK_reservation_release_bounds',
  '"released_original_amount_minor" >= 0 AND "released_original_amount_minor" <= "original_amount_minor" AND "released_program_amount_minor" >= 0 AND "released_program_amount_minor" <= "program_amount_minor"',
)
export class InvoiceReservationEntity {
  @PrimaryGeneratedColumn('uuid')
  declare id: string;

  @Column({ name: 'program_id', type: 'uuid' })
  declare programId: string;

  @Column({ name: 'invoice_id', type: 'varchar', length: 128 })
  declare invoiceId: string;

  @Column({ name: 'original_currency', type: 'varchar', length: 3 })
  declare originalCurrency: CurrencyCode;

  @Column({ name: 'original_amount_minor', type: 'bigint', transformer: bigintTransformer })
  declare originalAmountMinor: bigint;

  @Column({ name: 'released_original_amount_minor', type: 'bigint', transformer: bigintTransformer })
  declare releasedOriginalAmountMinor: bigint;

  @Column({ name: 'program_currency', type: 'varchar', length: 3 })
  declare programCurrency: CurrencyCode;

  @Column({ name: 'program_amount_minor', type: 'bigint', transformer: bigintTransformer })
  declare programAmountMinor: bigint;

  @Column({ name: 'released_program_amount_minor', type: 'bigint', transformer: bigintTransformer })
  declare releasedProgramAmountMinor: bigint;

  @Column({ name: 'fx_rate_id', type: 'varchar', length: 128 })
  declare fxRateId: string;

  @Column({ name: 'fx_rate', type: 'numeric', precision: 30, scale: 12 })
  declare fxRate: string;

  @Column({ type: 'enum', enum: ReservationStatus })
  declare status: ReservationStatus;

  @Column({ name: 'created_by', type: 'varchar', length: 128 })
  declare createdBy: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  declare updatedAt: Date;
}
