import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

import type { CurrencyCode } from '@/modules/capacity/types/currency.types';

@Entity({ name: 'fx_rates' })
@Index('IDX_fx_pair_effective', ['baseCurrency', 'quoteCurrency', 'effectiveAt'])
export class FxRateEntity {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  declare id: string;

  @Column({ name: 'base_currency', type: 'varchar', length: 3 })
  declare baseCurrency: CurrencyCode;

  @Column({ name: 'quote_currency', type: 'varchar', length: 3 })
  declare quoteCurrency: CurrencyCode;

  @Column({ type: 'numeric', precision: 30, scale: 12 })
  declare rate: string;

  @Column({ name: 'effective_at', type: 'timestamptz' })
  declare effectiveAt: Date;

  @Column({ type: 'varchar', length: 64 })
  declare source: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;
}
