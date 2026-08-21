import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length, Matches } from 'class-validator';

import { SUPPORTED_CURRENCIES } from '@/modules/capacity/types/currency.constants';
import type { CurrencyCode } from '@/modules/capacity/types/currency.types';
import { DECIMAL_AMOUNT_PATTERN } from '@/modules/capacity/types/money.constants';

export class CreateReservationDto {
  @ApiProperty({ example: 'invoice-2026-0001', maxLength: 128 })
  @IsString()
  @Length(1, 128)
  declare invoiceId: string;

  @ApiProperty({ example: '1250.45', description: 'Positive decimal string' })
  @IsString()
  @Matches(DECIMAL_AMOUNT_PATTERN)
  declare amount: string;

  @ApiProperty({ enum: SUPPORTED_CURRENCIES, example: 'EUR' })
  @IsIn(SUPPORTED_CURRENCIES)
  declare currency: CurrencyCode;
}
