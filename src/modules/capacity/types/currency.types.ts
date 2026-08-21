import type { SUPPORTED_CURRENCIES } from './currency.constants';

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];
