import type { ReservationStatus } from './capacity.enums';
import type { CurrencyCode } from './currency.types';
import type { MoneyResponse } from './money.types';

export interface CapacitySnapshotResponse {
  readonly programId: string;
  readonly currency: CurrencyCode;
  readonly totalLimit: string;
  readonly reserved: string;
  readonly available: string;
  readonly version: string;
  readonly asOf: string;
}

export interface FxRateResponse {
  readonly id: string;
  readonly rate: string;
}

export interface ReservationResponse {
  readonly reservationId: string;
  readonly programId: string;
  readonly invoiceId: string;
  readonly originalAmount: MoneyResponse;
  readonly reservedAmount: MoneyResponse;
  readonly fxRate: FxRateResponse;
  readonly status: ReservationStatus;
  readonly capacity: CapacitySnapshotResponse;
}

export interface ReleaseResponse {
  readonly reservationId: string;
  readonly programId: string;
  readonly invoiceId: string;
  readonly releasedAmount: MoneyResponse;
  readonly releasedProgramAmount: MoneyResponse;
  readonly outstandingAmount: MoneyResponse;
  readonly outstandingProgramAmount: MoneyResponse;
  readonly status: ReservationStatus;
  readonly capacity: CapacitySnapshotResponse;
}
