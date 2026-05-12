import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { TenantService } from './tenant.service';
import { CreateTenantDto } from './dto/create-tenant.dto';

@ApiTags('tenants')
@Controller('tenants')
export class TenantController {
  constructor(private readonly tenants: TenantService) {}

  @Post()
  @SkipThrottle()
  @ApiOperation({
    summary: 'Bootstrap: create tenant and default API key',
    description:
      'Open in MVP; protect in production with admin auth or disable.',
  })
  create(@Body() dto: CreateTenantDto) {
    return this.tenants.createTenant(dto.name, dto.technogymClientRef);
  }

  @Get()
  @SkipThrottle()
  list() {
    return this.tenants.listTenants();
  }

  @Get(':id')
  @SkipThrottle()
  get(@Param('id') id: string) {
    return this.tenants.getTenant(id);
  }

  @Post(':id/api-keys')
  @SkipThrottle()
  rotateKey(
    @Param('id') id: string,
    @Body() body: { label?: string },
  ) {
    return this.tenants.createApiKey(id, body?.label);
  }
}
