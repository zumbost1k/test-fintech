import type { CurrencyCode } from '@/modules/capacity/types/currency.types';

export interface UiRuntimeConfigResponse {
  readonly defaultProgramId: string;
  readonly localAuthEnabled: boolean;
  readonly supportedCurrencies: readonly CurrencyCode[];
}
