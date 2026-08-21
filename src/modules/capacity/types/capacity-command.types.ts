import type { CurrencyCode } from './currency.types';

export interface ReserveInvoiceCommand {
  readonly actorId: string;
  readonly amount: string;
  readonly currency: CurrencyCode;
  readonly idempotencyKey: string;
  readonly invoiceId: string;
  readonly programId: string;
}

export interface ReleaseInvoiceCommand {
  readonly actorId: string;
  readonly amount?: string;
  readonly idempotencyKey: string;
  readonly invoiceId: string;
  readonly programId: string;
}
