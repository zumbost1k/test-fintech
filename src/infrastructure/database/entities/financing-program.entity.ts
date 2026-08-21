import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

import type { CurrencyCode } from '@/modules/capacity/types/currency.types';
import { bigintTransformer } from '@/infrastructure/database/bigint.transformer';

@Entity({ name: 'financing_programs' })
@Check('CHK_program_limit_non_negative', '"total_limit_minor" >= 0')
@Check('CHK_program_reserved_non_negative', '"reserved_amount_minor" >= 0')
export class FinancingProgramEntity {
  @PrimaryColumn('uuid')
  declare id: string;

  @Column({ type: 'varchar', length: 3 })
  declare currency: CurrencyCode;

  @Column({ name: 'total_limit_minor', type: 'bigint', transformer: bigintTransformer })
  declare totalLimitMinor: bigint;

  @Column({ name: 'reserved_amount_minor', type: 'bigint', transformer: bigintTransformer })
  declare reservedAmountMinor: bigint;

  @Column({ type: 'bigint', transformer: bigintTransformer })
  declare version: bigint;

  @Column({
    name: 'last_treasury_version',
    type: 'bigint',
    nullable: true,
    transformer: bigintTransformer,
  })
  declare lastTreasuryVersion: bigint | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  declare updatedAt: Date;
}
