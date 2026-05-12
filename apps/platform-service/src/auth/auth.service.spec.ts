import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';
import { TenantService } from '../tenant/tenant.service';

const mockTenantService = () => ({ findByApiKeyHash: jest.fn() });
const mockJwtService = () => ({ signAsync: jest.fn() });

describe('AuthService', () => {
  let service: AuthService;
  let tenants: ReturnType<typeof mockTenantService>;
  let jwt: ReturnType<typeof mockJwtService>;

  beforeEach(async () => {
    tenants = mockTenantService();
    jwt = mockJwtService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: TenantService, useValue: tenants },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('issueTokenFromApiKey', () => {
    it('returns an accessToken for a valid API key', async () => {
      const rawKey = 'mw_valid-api-key-abcdef123456';
      const hash = createHash('sha256').update(rawKey).digest('hex');

      tenants.findByApiKeyHash.mockResolvedValue({
        id: 'key-id',
        tenantId: 'tenant-1',
        tenant: { id: 'tenant-1' },
      });
      jwt.signAsync.mockResolvedValue('signed.jwt.token');

      const result = await service.issueTokenFromApiKey(rawKey);

      expect(tenants.findByApiKeyHash).toHaveBeenCalledWith(hash);
      expect(result).toEqual({ accessToken: 'signed.jwt.token' });
    });

    it('signs the JWT with the correct payload shape', async () => {
      tenants.findByApiKeyHash.mockResolvedValue({
        id: 'key-id',
        tenantId: 'tenant-abc',
        tenant: { id: 'tenant-abc' },
      });
      jwt.signAsync.mockResolvedValue('token');

      await service.issueTokenFromApiKey('mw_any-key');

      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: 'key-id',
        tenantId: 'tenant-abc',
        typ: 'tenant_api',
      });
    });

    it('throws UnauthorizedException when the key hash is not found', async () => {
      tenants.findByApiKeyHash.mockResolvedValue(null);

      await expect(service.issueTokenFromApiKey('mw_bad-key')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedException when the record has no tenant relation', async () => {
      tenants.findByApiKeyHash.mockResolvedValue({ id: 'k', tenantId: 't', tenant: null });

      await expect(service.issueTokenFromApiKey('mw_key')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('hashes the raw key with SHA-256 before lookup', async () => {
      tenants.findByApiKeyHash.mockResolvedValue(null);
      const rawKey = 'mw_super-secret-key';
      const expectedHash = createHash('sha256').update(rawKey).digest('hex');

      await service.issueTokenFromApiKey(rawKey).catch(() => undefined);

      expect(tenants.findByApiKeyHash).toHaveBeenCalledWith(expectedHash);
      expect(tenants.findByApiKeyHash).not.toHaveBeenCalledWith(rawKey);
    });
  });
});
