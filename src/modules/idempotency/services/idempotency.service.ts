import { ConflictException, Injectable, InternalServerErrorException } from '@nestjs/common';

import { SAFE_IDENTIFIER_PATTERN } from '@/common/constants/validation.constants';
import { toJsonObject } from '@/common/utils/json.util';
import { IdempotencyRecordEntity } from '@/infrastructure/database/entities';
import { IdempotencyStatus } from '@/modules/idempotency/types/idempotency.enums';
import type {
  CompleteIdempotencyCommand,
  IdempotencyClaim,
  IdempotencyClaimCommand,
  IdempotencyUpdateResultRow,
} from '@/modules/idempotency/types/idempotency.types';

@Injectable()
export class IdempotencyService {
  validateKey(key: string | undefined): string {
    if (key === undefined || !SAFE_IDENTIFIER_PATTERN.test(key)) {
      throw new ConflictException(
        'Idempotency-Key must contain 8-128 letters, digits, dots, underscores, colons, or hyphens',
      );
    }

    return key;
  }

  async claim<TResponse>(
    command: IdempotencyClaimCommand<TResponse>,
  ): Promise<IdempotencyClaim<TResponse>> {
    const repository = command.manager.getRepository(IdempotencyRecordEntity);
    const insertion = await repository
      .createQueryBuilder()
      .insert()
      .values({
        key: command.key,
        operation: command.operation,
        requestHash: command.requestHash,
        responseBody: null,
        responseStatus: null,
        status: IdempotencyStatus.Pending,
      })
      .orIgnore()
      .returning(['idempotency_key'])
      .execute();

    const returnedRows: unknown = insertion.raw;

    if (Array.isArray(returnedRows) && returnedRows.length > 0) {
      return { kind: 'owned' };
    }

    const existing = await repository.findOneByOrFail({
      key: command.key,
      operation: command.operation,
    });

    if (existing.requestHash !== command.requestHash) {
      throw new ConflictException('Idempotency-Key was already used with a different request');
    }

    if (
      existing.status !== IdempotencyStatus.Completed ||
      existing.responseStatus === null ||
      !command.guard(existing.responseBody)
    ) {
      throw new InternalServerErrorException('Stored idempotency response is incomplete');
    }

    return {
      kind: 'replay',
      response: existing.responseBody,
      statusCode: existing.responseStatus,
    };
  }

  async complete<TResponse>(command: CompleteIdempotencyCommand<TResponse>): Promise<void> {
    const [result] = await command.manager.query<IdempotencyUpdateResultRow[]>(
      `
        WITH updated AS (
          UPDATE idempotency_records
          SET response_body = $1::jsonb,
              response_status = $2,
              status = $3,
              updated_at = CURRENT_TIMESTAMP
          WHERE idempotency_key = $4
            AND operation = $5
          RETURNING 1
        )
        SELECT COUNT(*)::integer AS affected
        FROM updated
      `,
      [
        JSON.stringify(toJsonObject(command.response)),
        command.statusCode,
        IdempotencyStatus.Completed,
        command.key,
        command.operation,
      ],
    );

    if (result?.affected !== 1) {
      throw new InternalServerErrorException('Idempotency record disappeared before completion');
    }
  }
}
