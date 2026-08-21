import type { CurrencyCode } from './types/api.enums.js';
import type { IdempotencyOperation } from './types/ui.types.js';

export const formatMoney = (amount: string, currency: CurrencyCode): string => {
  const [major = '0', fraction = '00'] = amount.split('.');
  const groupedMajor = major.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return `${groupedMajor}.${fraction} ${currency}`;
};

export const formatTimestamp = (value: string): string => {
  const timestamp = new Date(value);

  return Number.isNaN(timestamp.getTime()) ? value : timestamp.toLocaleString('en-GB');
};

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'An unknown error occurred';

export const createIdempotencyKey = (operation: IdempotencyOperation): string =>
  `${operation}-${crypto.randomUUID()}`;
