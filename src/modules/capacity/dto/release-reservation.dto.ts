import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

import { DECIMAL_AMOUNT_PATTERN } from '@/modules/capacity/types/money.constants';

export class ReleaseReservationDto {
  @ApiPropertyOptional({
    example: '500.00',
    description: 'Amount in the original invoice currency; omit to release the full remainder',
  })
  @IsOptional()
  @IsString()
  @Matches(DECIMAL_AMOUNT_PATTERN)
  declare amount?: string;
}
