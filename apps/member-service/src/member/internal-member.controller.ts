import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TenantId } from '@membership/shared';
import { MemberService } from './member.service';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

/**
 * Minimal read model for membership-service (age, tenant scope).
 */
@ApiTags('internal')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('internal/members')
export class InternalMemberController {
  constructor(private readonly members: MemberService) {}

  @Get(':id/summary')
  @ApiOperation({ summary: 'Member summary for other services' })
  summary(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.members.findOne(tenantId, id).then((m) => ({
      id: m.id,
      tenantId: m.tenantId,
      dateOfBirth: m.dateOfBirth,
      status: m.status,
    }));
  }
}
