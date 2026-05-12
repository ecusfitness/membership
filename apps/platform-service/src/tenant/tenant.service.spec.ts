import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TenantService } from './tenant.service';
import { Tenant } from '../entities/tenant.entity';
import { ApiKey } from '../entities/api-key.entity';

const makeMockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
});

describe('TenantService', () => {
  let service: TenantService;
  let tenantRepo: ReturnType<typeof makeMockRepo>;
  let keyRepo: ReturnType<typeof makeMockRepo>;

  beforeEach(async () => {
    tenantRepo = makeMockRepo();
    keyRepo = makeMockRepo();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantService,
        { provide: getRepositoryToken(Tenant), useValue: tenantRepo },
        { provide: getRepositoryToken(ApiKey), useValue: keyRepo },
      ],
    }).compile();

    service = module.get(TenantService);
  });

  describe('createTenant', () => {
    it('creates a tenant and returns a plain API key starting with mw_', async () => {
      const tenant = { id: 'tenant-1', name: 'Gym Alpha' };
      tenantRepo.create.mockReturnValue(tenant);
      tenantRepo.save.mockResolvedValue(tenant);
      keyRepo.create.mockReturnValue({});
      keyRepo.save.mockResolvedValue({});

      const { tenant: created, apiKeyPlain } = await service.createTenant('Gym Alpha');

      expect(tenantRepo.save).toHaveBeenCalledWith(tenant);
      expect(keyRepo.save).toHaveBeenCalled();
      expect(created).toBe(tenant);
      expect(apiKeyPlain).toMatch(/^mw_/);
    });

    it('stores a SHA-256 hash, never the plain key', async () => {
      const tenant = { id: 'tenant-1', name: 'Gym' };
      tenantRepo.create.mockReturnValue(tenant);
      tenantRepo.save.mockResolvedValue(tenant);
      keyRepo.create.mockImplementation((data: any) => data);
      keyRepo.save.mockResolvedValue({});

      const { apiKeyPlain } = await service.createTenant('Gym');

      const savedArg = keyRepo.create.mock.calls[0][0] as { keyHash: string };
      expect(savedArg.keyHash).not.toBe(apiKeyPlain);
      expect(savedArg.keyHash).toHaveLength(64); // SHA-256 hex
      expect(savedArg.keyHash).toMatch(/^[0-9a-f]+$/);
    });

    it('passes technogymClientRef when provided', async () => {
      tenantRepo.create.mockImplementation((d: any) => d);
      tenantRepo.save.mockResolvedValue({ id: 't' });
      keyRepo.create.mockReturnValue({});
      keyRepo.save.mockResolvedValue({});

      await service.createTenant('Gym', 'client-ref-123');

      expect(tenantRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ technogymClientRef: 'client-ref-123' }),
      );
    });
  });

  describe('createApiKey', () => {
    it('returns a new plain key for an existing tenant', async () => {
      tenantRepo.findOne.mockResolvedValue({ id: 'tenant-1' });
      keyRepo.create.mockReturnValue({});
      keyRepo.save.mockResolvedValue({});

      const { apiKeyPlain } = await service.createApiKey('tenant-1', 'backup');

      expect(apiKeyPlain).toMatch(/^mw_/);
    });

    it('throws NotFoundException when tenant does not exist', async () => {
      tenantRepo.findOne.mockResolvedValue(null);

      await expect(service.createApiKey('missing', 'label')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByApiKeyHash', () => {
    it('returns the ApiKey record with its tenant relation', async () => {
      const record = { id: 'k-1', tenantId: 't-1', tenant: { id: 't-1' } };
      keyRepo.findOne.mockResolvedValue(record);

      const result = await service.findByApiKeyHash('abc123hash');

      expect(keyRepo.findOne).toHaveBeenCalledWith({
        where: { keyHash: 'abc123hash' },
        relations: ['tenant'],
      });
      expect(result).toBe(record);
    });

    it('returns null when the hash is not found', async () => {
      keyRepo.findOne.mockResolvedValue(null);
      await expect(service.findByApiKeyHash('unknown')).resolves.toBeNull();
    });
  });

  describe('listTenants', () => {
    it('returns tenants ordered by createdAt DESC', async () => {
      const tenants = [{ id: 't2' }, { id: 't1' }];
      tenantRepo.find.mockResolvedValue(tenants);

      const result = await service.listTenants();

      expect(tenantRepo.find).toHaveBeenCalledWith({ order: { createdAt: 'DESC' } });
      expect(result).toBe(tenants);
    });
  });

  describe('getTenant', () => {
    it('returns the tenant when found', async () => {
      const tenant = { id: 'tenant-1' };
      tenantRepo.findOne.mockResolvedValue(tenant);

      await expect(service.getTenant('tenant-1')).resolves.toBe(tenant);
    });

    it('throws NotFoundException when tenant does not exist', async () => {
      tenantRepo.findOne.mockResolvedValue(null);

      await expect(service.getTenant('ghost')).rejects.toThrow(NotFoundException);
    });
  });
});
