import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

import type { JsonObject } from '@/common/types/json.types';
import {
  IdempotencyOperation,
  IdempotencyStatus,
} from '@/modules/idempotency/types/idempotency.enums';

@Entity({ name: 'idempotency_records' })
export class IdempotencyRecordEntity {
  @PrimaryColumn({ name: 'idempotency_key', type: 'varchar', length: 128 })
  declare key: string;

  @PrimaryColumn({ type: 'enum', enum: IdempotencyOperation })
  declare operation: IdempotencyOperation;

  @Column({ name: 'request_hash', type: 'char', length: 64 })
  declare requestHash: string;

  @Column({ type: 'enum', enum: IdempotencyStatus })
  declare status: IdempotencyStatus;

  @Column({ name: 'response_status', type: 'smallint', nullable: true })
  declare responseStatus: number | null;

  @Column({ name: 'response_body', type: 'jsonb', nullable: true })
  declare responseBody: JsonObject | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  declare createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  declare updatedAt: Date;
}
