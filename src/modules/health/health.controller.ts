import { Controller, Get } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';

import { HealthService } from './health.service';
import type { LivenessResponse, ReadinessResponse } from './health.types';

@ApiTags('operations')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('live')
  @ApiExcludeEndpoint()
  liveness(): LivenessResponse {
    return { status: 'up' };
  }

  @Get('ready')
  @ApiExcludeEndpoint()
  readiness(): Promise<ReadinessResponse> {
    return this.healthService.readiness();
  }
}
