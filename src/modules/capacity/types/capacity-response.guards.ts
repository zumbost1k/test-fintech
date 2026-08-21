import { ReservationStatus } from './capacity.enums';
import { isRecord } from '@/common/utils/type-guards.util';
import type {
  CapacitySnapshotResponse,
  ReleaseResponse,
  ReservationResponse,
} from './capacity-api.types';
import { isCurrencyCode } from './currency.guards';
import type { MoneyResponse } from './money.types';

const isMoneyResponse = (value: unknown): value is MoneyResponse =>
  isRecord(value) && typeof value.amount === 'string' && isCurrencyCode(value.currency);

export const isCapacitySnapshot = (value: unknown): value is CapacitySnapshotResponse =>
  isRecord(value) &&
  typeof value.programId === 'string' &&
  isCurrencyCode(value.currency) &&
  typeof value.totalLimit === 'string' &&
  typeof value.reserved === 'string' &&
  typeof value.available === 'string' &&
  typeof value.version === 'string' &&
  typeof value.asOf === 'string';

const isReservationStatus = (value: unknown): value is ReservationStatus =>
  typeof value === 'string' && Object.values(ReservationStatus).includes(value as ReservationStatus);

export const isReservationResponse = (value: unknown): value is ReservationResponse =>
  isRecord(value) &&
  typeof value.reservationId === 'string' &&
  typeof value.programId === 'string' &&
  typeof value.invoiceId === 'string' &&
  isMoneyResponse(value.originalAmount) &&
  isMoneyResponse(value.reservedAmount) &&
  isRecord(value.fxRate) &&
  typeof value.fxRate.id === 'string' &&
  typeof value.fxRate.rate === 'string' &&
  isReservationStatus(value.status) &&
  isCapacitySnapshot(value.capacity);

export const isReleaseResponse = (value: unknown): value is ReleaseResponse =>
  isRecord(value) &&
  typeof value.reservationId === 'string' &&
  typeof value.programId === 'string' &&
  typeof value.invoiceId === 'string' &&
  isMoneyResponse(value.releasedAmount) &&
  isMoneyResponse(value.releasedProgramAmount) &&
  isMoneyResponse(value.outstandingAmount) &&
  isMoneyResponse(value.outstandingProgramAmount) &&
  isReservationStatus(value.status) &&
  isCapacitySnapshot(value.capacity);
