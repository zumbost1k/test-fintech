import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { LessThanOrEqual } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { FxRateEntity } from '@/infrastructure/database/entities';
import { MoneyService } from '@/modules/capacity/services/money.service';
import type { CurrencyCode } from '@/modules/capacity/types/currency.types';
import type { ResolvedFxRate } from '@/modules/fx/types/fx-rate.types';

@Injectable()
export class FxRateService {
  constructor(private readonly moneyService: MoneyService) {}

  async resolve(
    manager: EntityManager,
    baseCurrency: CurrencyCode,
    quoteCurrency: CurrencyCode,
    effectiveAt = new Date(),
  ): Promise<ResolvedFxRate> {
    if (baseCurrency === quoteCurrency) {
      return {
        baseCurrency,
        id: `identity-${baseCurrency}`,
        quoteCurrency,
        rate: '1',
        scaledRate: this.moneyService.parseRate('1'),
      };
    }

    const entity = await manager.getRepository(FxRateEntity).findOne({
      where: { baseCurrency, quoteCurrency, effectiveAt: LessThanOrEqual(effectiveAt) },
      order: { effectiveAt: 'DESC' },
    });

    if (entity === null) {
      throw new UnprocessableEntityException(
        `No FX rate is available for ${baseCurrency}/${quoteCurrency}`,
      );
    }

    return {
      baseCurrency,
      id: entity.id,
      quoteCurrency,
      rate: entity.rate,
      scaledRate: this.moneyService.parseRate(entity.rate),
    };
  }
}
