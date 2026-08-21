import { Injectable } from '@nestjs/common';

import type { FinancingProgramEntity } from '@/infrastructure/database/entities';
import type { CapacitySnapshotResponse } from '@/modules/capacity/types/capacity-api.types';
import { MoneyService } from './money.service';

@Injectable()
export class CapacityMapperService {
  constructor(private readonly moneyService: MoneyService) {}

  toSnapshot(program: FinancingProgramEntity): CapacitySnapshotResponse {
    return {
      programId: program.id,
      currency: program.currency,
      totalLimit: this.moneyService.formatAmount(program.totalLimitMinor, program.currency),
      reserved: this.moneyService.formatAmount(program.reservedAmountMinor, program.currency),
      available: this.moneyService.formatAmount(
        program.totalLimitMinor - program.reservedAmountMinor,
        program.currency,
      ),
      version: program.version.toString(),
      asOf: program.updatedAt.toISOString(),
    };
  }
}
