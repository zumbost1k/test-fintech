import type { CurrencyCode } from './currency.types';

export interface ProgramBalanceUpdate {
  readonly currency: CurrencyCode;
  readonly id: string;
  readonly reservedAmountMinor: bigint;
  readonly totalLimitMinor: bigint;
  readonly updatedAt: Date;
  readonly version: bigint;
}
