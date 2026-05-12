import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'crypto';
import { AccessTokenPayload } from '@membership/shared';
import { TenantService } from '../tenant/tenant.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly tenants: TenantService,
    private readonly jwt: JwtService,
  ) {}

  async issueTokenFromApiKey(apiKey: string): Promise<{ accessToken: string }> {
    const hash = createHash('sha256').update(apiKey).digest('hex');
    const record = await this.tenants.findByApiKeyHash(hash);
    if (!record?.tenant) {
      throw new UnauthorizedException('Invalid API key');
    }
    const payload: AccessTokenPayload = {
      sub: record.id,
      tenantId: record.tenantId,
      typ: 'tenant_api',
    };
    const accessToken = await this.jwt.signAsync(payload);
    return { accessToken };
  }
}
