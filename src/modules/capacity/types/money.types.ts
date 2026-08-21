import type { CurrencyCode } from './currency.types';

export interface Money {
  readonly amountMinor: bigint;
  readonly currency: CurrencyCode;
}

export interface MoneyResponse {
  readonly amount: string;
  readonly currency: CurrencyCode;
}
