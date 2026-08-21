import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

import { bigintTransformer } from '@/infrastructure/database/bigint.transformer';

@Entity({ name: 'reconciliation_runs' })
export class ReconciliationRunEntity {
  @PrimaryGeneratedColumn('uuid')
  declare id: string;

  @Column({ name: 'event_id', type: 'varchar', length: 128 })
  declare eventId: string;

  @Column({ name: 'program_id', type: 'uuid' })
  declare programId: string;

  @Column({ name: 'source_version', type: 'bigint', transformer: bigintTransformer })
  declare sourceVersion: bigint;

  @Column({ name: 'included_program_version', type: 'bigint', transformer: bigintTransformer })
  declare includedProgramVersion: bigint;

  @Column({ name: 'previous_reserved_minor', type: 'bigint', transformer: bigintTransformer })
  declare previousReservedMinor: bigint;

  @Column({ name: 'reconciled_reserved_minor', type: 'bigint', transformer: bigintTransformer })
  declare reconciledReservedMinor: bigint;

  @Column({ name: 'local_delta_minor', type: 'bigint', transformer: bigintTransformer })
  declare localDeltaMinor: bigint;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;
}
