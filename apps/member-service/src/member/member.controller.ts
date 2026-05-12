import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TenantId } from '@membership/shared';
import { MemberService } from './member.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

@ApiTags('members')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('members')
export class MemberController {
  constructor(private readonly members: MemberService) {}

  @Post()
  @ApiOperation({ summary: 'Create member' })
  create(@TenantId() tenantId: string, @Body() dto: CreateMemberDto) {
    return this.members.create(tenantId, dto);
  }

  @Get()
  list(@TenantId() tenantId: string) {
    return this.members.list(tenantId);
  }

  @Get(':id')
  get(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.members.findOne(tenantId, id);
  }

  @Patch(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.members.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.members.remove(tenantId, id);
  }

  @Put(':id/groups')
  setGroups(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() body: { groupIds: string[] },
  ) {
    return this.members.setGroups(tenantId, id, body.groupIds);
  }
}
