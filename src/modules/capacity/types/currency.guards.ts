import { SUPPORTED_CURRENCIES } from './currency.constants';
import type { CurrencyCode } from './currency.types';

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  typeof value === 'string' &&
  SUPPORTED_CURRENCIES.some((currency): boolean => currency === value);
