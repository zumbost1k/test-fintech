import type { CurrencyCode } from '@/modules/capacity/types/currency.types';

export interface TreasuryCapacitySnapshotMessage {
  readonly asOf: string;
  readonly currency: CurrencyCode;
  readonly eventId: string;
  readonly includedProgramVersion: string;
  readonly programId: string;
  readonly reservedAmount: string;
  readonly schemaVersion: 1;
  readonly sourceVersion: string;
  readonly totalLimit: string;
}

export type ReconciliationResult = 'applied' | 'duplicate' | 'stale';

export interface LocalDeltaRow {
  readonly amount: string;
}
