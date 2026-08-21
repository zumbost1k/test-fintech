import type { CurrencyCode, ReservationStatus } from './api.enums.js';

export interface LocalSessionResponse {
  readonly accessToken: string;
  readonly expiresInSeconds: number;
  readonly tokenType: 'Bearer';
}

export interface UiRuntimeConfigResponse {
  readonly defaultProgramId: string;
  readonly localAuthEnabled: boolean;
  readonly supportedCurrencies: readonly CurrencyCode[];
}

export interface CapacitySnapshot {
  readonly programId: string;
  readonly currency: CurrencyCode;
  readonly totalLimit: string;
  readonly reserved: string;
  readonly available: string;
  readonly version: string;
  readonly asOf: string;
}

export interface MoneyResponse {
  readonly amount: string;
  readonly currency: CurrencyCode;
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
  readonly capacity: CapacitySnapshot;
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
  readonly capacity: CapacitySnapshot;
}

export interface CreateReservationRequest {
  readonly invoiceId: string;
  readonly amount: string;
  readonly currency: CurrencyCode;
}

export interface ReleaseReservationRequest {
  readonly amount?: string;
}
