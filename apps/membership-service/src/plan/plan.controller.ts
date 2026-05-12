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
import { TenantId } from '@membership/shared';
import { PlanService } from './plan.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { TenantThrottlerGuard } from '../guards/tenant-throttler.guard';

@ApiTags('plans')
@ApiBearerAuth()
@UseGuards(TenantThrottlerGuard)
@Controller('plans')
export class PlanController {
  constructor(private readonly plans: PlanService) {}

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreatePlanDto) {
    return this.plans.create(tenantId, dto);
  }

  @Get()
  list(@TenantId() tenantId: string) {
    return this.plans.list(tenantId);
  }

  @Get(':id')
  get(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.plans.findOne(tenantId, id);
  }

  @Patch(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.plans.update(tenantId, id, dto);
  }

  @Delete(':id')
  remove(@TenantId() tenantId: string, @Param('id') id: string) {
    return this.plans.remove(tenantId, id);
  }
}
