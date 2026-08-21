import { CurrencyCode, ReservationStatus } from '../types/api.enums.js';

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = Object.values(CurrencyCode);
export const SUPPORTED_CURRENCY_VALUES: ReadonlySet<string> = new Set(SUPPORTED_CURRENCIES);
export const RESERVATION_STATUS_VALUES: ReadonlySet<string> = new Set(
  Object.values(ReservationStatus),
);
