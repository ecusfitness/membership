import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GroupService } from './group.service';
import { Group } from '../entities/group.entity';

const makeMockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
});

const TENANT = 'tenant-1';

describe('GroupService', () => {
  let service: GroupService;
  let repo: ReturnType<typeof makeMockRepo>;

  beforeEach(async () => {
    repo = makeMockRepo();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupService,
        { provide: getRepositoryToken(Group), useValue: repo },
      ],
    }).compile();

    service = module.get(GroupService);
  });

  describe('create', () => {
    it('persists and returns the new group', async () => {
      const group = { id: 'g-1', tenantId: TENANT, name: 'VIP' } as Group;
      repo.create.mockReturnValue(group);
      repo.save.mockResolvedValue(group);

      const result = await service.create(TENANT, 'VIP');

      expect(repo.create).toHaveBeenCalledWith({ tenantId: TENANT, name: 'VIP' });
      expect(repo.save).toHaveBeenCalledWith(group);
      expect(result).toBe(group);
    });
  });

  describe('list', () => {
    it('returns groups for the tenant ordered by name ASC', async () => {
      const groups = [{ id: 'g-1', name: 'Bronze' }, { id: 'g-2', name: 'Gold' }];
      repo.find.mockResolvedValue(groups);

      const result = await service.list(TENANT);

      expect(repo.find).toHaveBeenCalledWith({
        where: { tenantId: TENANT },
        order: { name: 'ASC' },
      });
      expect(result).toBe(groups);
    });
  });

  describe('findOne', () => {
    it('returns the group when found', async () => {
      const group = { id: 'g-1' } as Group;
      repo.findOne.mockResolvedValue(group);

      await expect(service.findOne(TENANT, 'g-1')).resolves.toBe(group);
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 'g-1', tenantId: TENANT } });
    });

    it('throws NotFoundException when the group does not exist', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne(TENANT, 'missing')).rejects.toThrow(NotFoundException);
    });

    it('is tenant-scoped (passes tenantId to the query)', async () => {
      repo.findOne.mockResolvedValue(null);

      await service.findOne(TENANT, 'g-1').catch(() => undefined);

      expect(repo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ tenantId: TENANT }) }),
      );
    });
  });

  describe('update', () => {
    it('changes the name and saves', async () => {
      const group = { id: 'g-1', name: 'Old' } as Group;
      repo.findOne.mockResolvedValue(group);
      repo.save.mockResolvedValue({ ...group, name: 'New' });

      await service.update(TENANT, 'g-1', 'New');

      expect(group.name).toBe('New');
      expect(repo.save).toHaveBeenCalledWith(group);
    });

    it('throws NotFoundException when group does not exist', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.update(TENANT, 'ghost', 'New')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('removes the group', async () => {
      const group = { id: 'g-1' } as Group;
      repo.findOne.mockResolvedValue(group);
      repo.remove.mockResolvedValue(undefined);

      await service.remove(TENANT, 'g-1');

      expect(repo.remove).toHaveBeenCalledWith(group);
    });

    it('throws NotFoundException when group does not exist', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.remove(TENANT, 'ghost')).rejects.toThrow(NotFoundException);
    });
  });
});
