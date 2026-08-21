import type { CurrencyCode } from '@/modules/capacity/types/currency.types';

export interface ResolvedFxRate {
  readonly baseCurrency: CurrencyCode;
  readonly id: string;
  readonly quoteCurrency: CurrencyCode;
  readonly rate: string;
  readonly scaledRate: bigint;
}
