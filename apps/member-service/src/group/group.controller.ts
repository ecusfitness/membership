import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';
import { TenantId } from '@membership/shared';
import { GroupService } from './group.service';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

class CreateGroupDto {
  @IsString()
  @MinLength(1)
  name!: string;
}

@ApiTags('groups')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('groups')
export class GroupController {
  constructor(private readonly groups: GroupService) {}

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateGroupDto) {
    return this.groups.create(tenantId, dto.name);
  }

  @Get()
  list(@TenantId() tenantId: string) {
    return this.groups.list(tenantId);
  }

  @Get(':id')
  get(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.groups.findOne(tenantId, id);
  }

  @Patch(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: CreateGroupDto,
  ) {
    return this.groups.update(tenantId, id, dto.name);
  }

  @Delete(':id')
  remove(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.groups.remove(tenantId, id);
  }
}
