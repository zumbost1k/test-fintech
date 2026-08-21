import {
  DECIMAL_STRING_PATTERN,
  NON_NEGATIVE_INTEGER_STRING_PATTERN,
  UUID_STRING_PATTERN,
} from '@/common/constants/validation.constants';
import { isRecord } from '@/common/utils/type-guards.util';
import { isCurrencyCode } from '@/modules/capacity/types/currency.guards';
import type { TreasuryCapacitySnapshotMessage } from './reconciliation.types';

export const isTreasuryCapacitySnapshot = (
  value: unknown,
): value is TreasuryCapacitySnapshotMessage =>
  isRecord(value) &&
  value.schemaVersion === 1 &&
  typeof value.eventId === 'string' &&
  value.eventId.length >= 8 &&
  value.eventId.length <= 128 &&
  typeof value.programId === 'string' &&
  UUID_STRING_PATTERN.test(value.programId) &&
  typeof value.sourceVersion === 'string' &&
  NON_NEGATIVE_INTEGER_STRING_PATTERN.test(value.sourceVersion) &&
  typeof value.includedProgramVersion === 'string' &&
  NON_NEGATIVE_INTEGER_STRING_PATTERN.test(value.includedProgramVersion) &&
  typeof value.asOf === 'string' &&
  !Number.isNaN(Date.parse(value.asOf)) &&
  isCurrencyCode(value.currency) &&
  typeof value.totalLimit === 'string' &&
  DECIMAL_STRING_PATTERN.test(value.totalLimit) &&
  typeof value.reservedAmount === 'string' &&
  DECIMAL_STRING_PATTERN.test(value.reservedAmount);
