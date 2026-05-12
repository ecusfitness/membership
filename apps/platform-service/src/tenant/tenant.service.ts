import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHash, randomBytes } from 'crypto';
import { Tenant } from '../entities/tenant.entity';
import { ApiKey } from '../entities/api-key.entity';

@Injectable()
export class TenantService {
  constructor(
    @InjectRepository(Tenant) private readonly tenants: Repository<Tenant>,
    @InjectRepository(ApiKey) private readonly keys: Repository<ApiKey>,
  ) {}

  async createTenant(
    name: string,
    technogymClientRef?: string,
  ): Promise<{ tenant: Tenant; apiKeyPlain: string }> {
    const tenant = this.tenants.create({
      name,
      technogymClientRef: technogymClientRef ?? null,
    });
    await this.tenants.save(tenant);
    const apiKeyPlain = `mw_${randomBytes(24).toString('base64url')}`;
    const keyHash = createHash('sha256').update(apiKeyPlain).digest('hex');
    await this.keys.save(
      this.keys.create({
        tenantId: tenant.id,
        keyHash,
        label: 'default',
      }),
    );
    return { tenant, apiKeyPlain };
  }

  async createApiKey(
    tenantId: string,
    label?: string,
  ): Promise<{ apiKeyPlain: string }> {
    const tenant = await this.tenants.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }
    const apiKeyPlain = `mw_${randomBytes(24).toString('base64url')}`;
    const keyHash = createHash('sha256').update(apiKeyPlain).digest('hex');
    await this.keys.save(
      this.keys.create({ tenantId, keyHash, label: label ?? null }),
    );
    return { apiKeyPlain };
  }

  async findByApiKeyHash(keyHash: string): Promise<ApiKey | null> {
    return this.keys.findOne({
      where: { keyHash },
      relations: ['tenant'],
    });
  }

  listTenants(): Promise<Tenant[]> {
    return this.tenants.find({ order: { createdAt: 'DESC' } });
  }

  async getTenant(id: string): Promise<Tenant> {
    const t = await this.tenants.findOne({ where: { id } });
    if (!t) {
      throw new NotFoundException('Tenant not found');
    }
    return t;
  }
}
