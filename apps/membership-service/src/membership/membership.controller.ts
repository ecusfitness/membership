import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TenantId } from '@membership/shared';
import { MembershipService } from './membership.service';
import { AssignMembershipDto } from './dto/assign-membership.dto';
import { PauseMembershipDto } from './dto/pause-membership.dto';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

@ApiTags('member-memberships')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('member-memberships')
export class MembershipController {
  constructor(private readonly memberships: MembershipService) {}

  @Post('assign')
  assign(@TenantId() tenantId: string, @Body() dto: AssignMembershipDto) {
    return this.memberships.assign(tenantId, dto);
  }

  @Get('member/:memberId')
  listForMember(
    @TenantId() tenantId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.memberships.listForMember(tenantId, memberId);
  }

  @Get(':id')
  get(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.memberships.loadOne(tenantId, id);
  }

  @Post(':id/pause')
  pause(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: PauseMembershipDto,
  ) {
    return this.memberships.pause(tenantId, id, dto);
  }

  @Post(':id/resume')
  resume(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.memberships.resume(tenantId, id);
  }

  @Post(':id/cancel')
  cancel(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.memberships.cancel(tenantId, id);
  }

  @Post(':id/visits')
  recordVisit(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.memberships.recordVisit(tenantId, id);
  }
}
