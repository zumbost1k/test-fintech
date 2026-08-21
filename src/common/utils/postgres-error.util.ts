import { POSTGRES_UNIQUE_VIOLATION_CODE } from '@/common/constants/postgres.constants';
import type { PostgresError } from '@/common/types/postgres.types';

const isErrorWithCode = (error: unknown): error is PostgresError =>
  error instanceof Error && 'code' in error;

export const isPostgresUniqueViolation = (error: unknown, constraint?: string): boolean => {
  if (!isErrorWithCode(error) || error.code !== POSTGRES_UNIQUE_VIOLATION_CODE) {
    return false;
  }

  return (
    constraint === undefined ||
    error.constraint?.toLocaleLowerCase() === constraint.toLocaleLowerCase()
  );
};
