import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import { RequireScopes } from '@/modules/auth/decorators/require-scopes.decorator';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RedisRateLimitGuard } from '@/modules/auth/guards/redis-rate-limit.guard';
import { ScopeGuard } from '@/modules/auth/guards/scope.guard';
import type { AuthenticatedUser } from '@/modules/auth/types/auth.types';
import {
  CAPACITY_READ_SCOPE,
  CAPACITY_WRITE_SCOPE,
} from '@/modules/auth/types/auth.constants';
import { IdempotencyService } from '@/modules/idempotency/services/idempotency.service';
import { CreateReservationDto } from '@/modules/capacity/dto/create-reservation.dto';
import { ReleaseReservationDto } from '@/modules/capacity/dto/release-reservation.dto';
import { CapacityService } from '@/modules/capacity/services/capacity.service';
import type {
  CapacitySnapshotResponse,
  ReleaseResponse,
  ReservationResponse,
} from '@/modules/capacity/types/capacity-api.types';

@ApiTags('capacity')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ScopeGuard, RedisRateLimitGuard)
@Controller('v1/programs/:programId')
export class CapacityController {
  constructor(
    private readonly capacityService: CapacityService,
    private readonly idempotencyService: IdempotencyService,
  ) {}

  @Get('capacity')
  @RequireScopes(CAPACITY_READ_SCOPE)
  @ApiOperation({ summary: 'Return the current strongly consistent program capacity' })
  @ApiParam({ name: 'programId', format: 'uuid' })
  getCapacity(
    @Param('programId', new ParseUUIDPipe()) programId: string,
  ): Promise<CapacitySnapshotResponse> {
    return this.capacityService.getCapacity(programId);
  }

  @Post('reservations')
  @HttpCode(HttpStatus.CREATED)
  @RequireScopes(CAPACITY_WRITE_SCOPE)
  @ApiOperation({ summary: 'Reserve program capacity for an invoice' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  reserve(
    @Param('programId', new ParseUUIDPipe()) programId: string,
    @Headers('idempotency-key') rawIdempotencyKey: string | undefined,
    @Body() body: CreateReservationDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ReservationResponse> {
    return this.capacityService.reserve({
      actorId: user.subject,
      amount: body.amount,
      currency: body.currency,
      idempotencyKey: this.idempotencyService.validateKey(rawIdempotencyKey),
      invoiceId: body.invoiceId,
      programId,
    });
  }

  @Post('reservations/:invoiceId/releases')
  @HttpCode(HttpStatus.OK)
  @RequireScopes(CAPACITY_WRITE_SCOPE)
  @ApiOperation({ summary: 'Release all or part of an invoice reservation' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  release(
    @Param('programId', new ParseUUIDPipe()) programId: string,
    @Param('invoiceId') invoiceId: string,
    @Headers('idempotency-key') rawIdempotencyKey: string | undefined,
    @Body() body: ReleaseReservationDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ReleaseResponse> {
    const command = {
      actorId: user.subject,
      idempotencyKey: this.idempotencyService.validateKey(rawIdempotencyKey),
      invoiceId,
      programId,
      ...(body.amount === undefined ? {} : { amount: body.amount }),
    };

    return this.capacityService.release(command);
  }
}
