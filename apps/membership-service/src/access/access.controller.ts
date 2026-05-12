import { Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { TenantId } from '@membership/shared';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AccessValidationService } from './access-validation.service';
import { MembershipService } from '../membership/membership.service';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

class ValidateAccessDto {
  @IsUUID('4')
  memberId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  at?: string;
}

@ApiTags('access')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('access')
export class AccessController {
  constructor(
    private readonly validation: AccessValidationService,
    private readonly memberships: MembershipService,
  ) {}

  @Post('validate')
  @ApiHeader({ name: 'x-tenant-timezone', required: false })
  async validate(
    @TenantId() tenantId: string,
    @Body() body: ValidateAccessDto,
    @Headers('authorization') authorization: string,
    @Headers('x-tenant-timezone') tz?: string,
  ) {
    const at = body.at ? new Date(body.at) : new Date();
    const result = await this.validation.validateAccess(
      tenantId,
      body.memberId,
      at,
      authorization ?? '',
      tz || 'UTC',
    );
    return result;
  }

  @Post('check-in')
  @ApiHeader({ name: 'x-tenant-timezone', required: false })
  async checkIn(
    @TenantId() tenantId: string,
    @Body() body: ValidateAccessDto,
    @Req() req: Request,
    @Headers('x-tenant-timezone') tz?: string,
  ) {
    const auth = req.headers.authorization ?? '';
    const at = body.at ? new Date(body.at) : new Date();
    const result = await this.validation.validateAccess(
      tenantId,
      body.memberId,
      at,
      auth,
      tz || 'UTC',
    );
    if (!result.allowed || !result.membershipId) {
      return { ...result, visit: null as null };
    }
    const membership = await this.memberships.recordVisit(
      tenantId,
      result.membershipId,
    );
    return { ...result, visit: { membershipId: membership.id, visitsUsed: membership.visitsUsed } };
  }
}
