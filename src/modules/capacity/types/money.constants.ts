import type { CurrencyCode } from './currency.types';

export { DECIMAL_STRING_PATTERN as DECIMAL_AMOUNT_PATTERN } from '@/common/constants/validation.constants';

export const CURRENCY_FRACTION_DIGITS: Readonly<Record<CurrencyCode, number>> = {
  EUR: 2,
  GBP: 2,
  PLN: 2,
  USD: 2,
};

export const FX_RATE_DECIMAL_PLACES = 12;
export const FX_RATE_SCALE = 10n ** BigInt(FX_RATE_DECIMAL_PLACES);
