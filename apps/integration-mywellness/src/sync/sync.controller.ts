import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { TenantId } from '@membership/shared';
import { SyncService } from './sync.service';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

class SyncUsersDto {
  /** OAuth / API token for MyWellness (per Technogym contract). */
  @IsString()
  @MinLength(8)
  mywellnessAccessToken!: string;
}

@ApiTags('sync')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @Post('users')
  @ApiOperation({ summary: 'Pull users from MyWellness and publish sync events' })
  run(
    @TenantId() tenantId: string,
    @Body() body: SyncUsersDto,
  ) {
    return this.sync.syncUsers(tenantId, body.mywellnessAccessToken);
  }
}
