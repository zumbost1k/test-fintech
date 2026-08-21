import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

import { InsufficientCapacityException } from '@/common/errors/insufficient-capacity.exception';
import { FinancingProgramEntity } from '@/infrastructure/database/entities';

@Injectable()
export class ProgramBalanceService {
  async reserve(
    manager: EntityManager,
    programId: string,
    amountMinor: bigint,
  ): Promise<FinancingProgramEntity> {
    const result = await manager
      .createQueryBuilder()
      .update(FinancingProgramEntity)
      .set({
        reservedAmountMinor: () => '"reserved_amount_minor" + :amountMinor',
        updatedAt: () => 'CURRENT_TIMESTAMP',
        version: () => '"version" + 1',
      })
      .where('"id" = :programId', { programId })
      .andWhere('"total_limit_minor" - "reserved_amount_minor" >= :amountMinor', {
        amountMinor: amountMinor.toString(),
      })
      .setParameter('amountMinor', amountMinor.toString())
      .execute();

    if (result.affected !== 1) {
      const exists = await manager.getRepository(FinancingProgramEntity).existsBy({ id: programId });

      if (!exists) {
        throw new NotFoundException(`Financing program ${programId} was not found`);
      }

      throw new InsufficientCapacityException();
    }

    return this.getProgramOrThrow(manager, programId);
  }

  async release(
    manager: EntityManager,
    programId: string,
    amountMinor: bigint,
  ): Promise<FinancingProgramEntity> {
    const result = await manager
      .createQueryBuilder()
      .update(FinancingProgramEntity)
      .set({
        reservedAmountMinor: () => '"reserved_amount_minor" - :amountMinor',
        updatedAt: () => 'CURRENT_TIMESTAMP',
        version: () => '"version" + 1',
      })
      .where('"id" = :programId', { programId })
      .andWhere('"reserved_amount_minor" >= :amountMinor', {
        amountMinor: amountMinor.toString(),
      })
      .setParameter('amountMinor', amountMinor.toString())
      .execute();

    if (result.affected !== 1) {
      throw new InternalServerErrorException('Program balance is inconsistent with its reservations');
    }

    return this.getProgramOrThrow(manager, programId);
  }

  private async getProgramOrThrow(
    manager: EntityManager,
    programId: string,
  ): Promise<FinancingProgramEntity> {
    const program = await manager.getRepository(FinancingProgramEntity).findOneBy({ id: programId });

    if (program === null) {
      throw new NotFoundException(`Financing program ${programId} was not found`);
    }

    return program;
  }
}
