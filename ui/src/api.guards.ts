import {
  RESERVATION_STATUS_VALUES,
  SUPPORTED_CURRENCY_VALUES,
} from './config/capacity.constants.js';
import type { CurrencyCode, ReservationStatus } from './types/api.enums.js';
import type {
  CapacitySnapshot,
  LocalSessionResponse,
  MoneyResponse,
  ReleaseResponse,
  ReservationResponse,
  UiRuntimeConfigResponse,
} from './types/api.types.js';
import type { UnknownRecord } from './types/guard.types.js';

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  isString(value) && SUPPORTED_CURRENCY_VALUES.has(value);

const isReservationStatus = (value: unknown): value is ReservationStatus =>
  typeof value === 'string' && RESERVATION_STATUS_VALUES.has(value);

const isMoney = (value: unknown): value is MoneyResponse =>
  isRecord(value) && isString(value.amount) && isCurrencyCode(value.currency);

export const isLocalSession = (value: unknown): value is LocalSessionResponse =>
  isRecord(value) &&
  isString(value.accessToken) &&
  typeof value.expiresInSeconds === 'number' &&
  value.tokenType === 'Bearer';

export const isUiRuntimeConfig = (value: unknown): value is UiRuntimeConfigResponse =>
  isRecord(value) &&
  isString(value.defaultProgramId) &&
  typeof value.localAuthEnabled === 'boolean' &&
  Array.isArray(value.supportedCurrencies) &&
  value.supportedCurrencies.every(isCurrencyCode);

export const isCapacitySnapshot = (value: unknown): value is CapacitySnapshot =>
  isRecord(value) &&
  isString(value.programId) &&
  isCurrencyCode(value.currency) &&
  isString(value.totalLimit) &&
  isString(value.reserved) &&
  isString(value.available) &&
  isString(value.version) &&
  isString(value.asOf);

export const isReservationResponse = (value: unknown): value is ReservationResponse =>
  isRecord(value) &&
  isString(value.reservationId) &&
  isString(value.programId) &&
  isString(value.invoiceId) &&
  isMoney(value.originalAmount) &&
  isMoney(value.reservedAmount) &&
  isRecord(value.fxRate) &&
  isString(value.fxRate.id) &&
  isString(value.fxRate.rate) &&
  isReservationStatus(value.status) &&
  isCapacitySnapshot(value.capacity);

export const isReleaseResponse = (value: unknown): value is ReleaseResponse =>
  isRecord(value) &&
  isString(value.reservationId) &&
  isString(value.programId) &&
  isString(value.invoiceId) &&
  isMoney(value.releasedAmount) &&
  isMoney(value.releasedProgramAmount) &&
  isMoney(value.outstandingAmount) &&
  isMoney(value.outstandingProgramAmount) &&
  isReservationStatus(value.status) &&
  isCapacitySnapshot(value.capacity);
