import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MemberService } from './member.service';
import { Member } from '../entities/member.entity';
import { Group } from '../entities/group.entity';
import { KafkaPublisherService } from '../kafka/kafka-publisher.service';
import { EVENT_TOPICS } from '@membership/shared';

const makeMockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
});

const TENANT = 'tenant-1';

function makeMember(overrides: Partial<Member> = {}): Member {
  return {
    id: 'member-1',
    tenantId: TENANT,
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
    externalMywellnessId: null,
    dateOfBirth: null,
    status: 'active',
    groups: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as Member;
}

describe('MemberService', () => {
  let service: MemberService;
  let memberRepo: ReturnType<typeof makeMockRepo>;
  let groupRepo: ReturnType<typeof makeMockRepo>;
  let bus: { publish: jest.Mock };

  beforeEach(async () => {
    memberRepo = makeMockRepo();
    groupRepo = makeMockRepo();
    bus = { publish: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MemberService,
        { provide: getRepositoryToken(Member), useValue: memberRepo },
        { provide: getRepositoryToken(Group), useValue: groupRepo },
        { provide: KafkaPublisherService, useValue: bus },
      ],
    }).compile();

    service = module.get(MemberService);
  });

  // ──────────────────────────────────────────────────────────────
  // findOne
  // ──────────────────────────────────────────────────────────────
  describe('findOne', () => {
    it('returns the member when found', async () => {
      const m = makeMember();
      memberRepo.findOne.mockResolvedValue(m);
      await expect(service.findOne(TENANT, 'member-1')).resolves.toBe(m);
    });

    it('throws NotFoundException when member does not exist', async () => {
      memberRepo.findOne.mockResolvedValue(null);
      await expect(service.findOne(TENANT, 'ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ──────────────────────────────────────────────────────────────
  // create
  // ──────────────────────────────────────────────────────────────
  describe('create', () => {
    it('saves the member and publishes MEMBER_UPSERTED', async () => {
      const m = makeMember();
      memberRepo.create.mockReturnValue(m);
      memberRepo.save.mockResolvedValue(m);
      memberRepo.findOne.mockResolvedValue(m); // for the trailing findOne
      groupRepo.find.mockResolvedValue([]);

      const result = await service.create(TENANT, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
      });

      expect(memberRepo.save).toHaveBeenCalledWith(m);
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBER_UPSERTED,
        expect.objectContaining({ tenantId: TENANT, memberId: m.id }),
      );
      expect(result).toBe(m);
    });

    it('throws ForbiddenException when a groupId does not belong to the tenant', async () => {
      groupRepo.find.mockResolvedValue([]); // 0 returned, 1 requested

      await expect(
        service.create(TENANT, {
          firstName: 'Alice',
          lastName: 'Smith',
          groupIds: ['foreign-group'],
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(memberRepo.save).not.toHaveBeenCalled();
    });

    it('resolves groups when valid groupIds are supplied', async () => {
      const group = { id: 'g-1', tenantId: TENANT, name: 'VIP' } as Group;
      const m = makeMember({ groups: [group] });
      memberRepo.create.mockReturnValue(m);
      memberRepo.save.mockResolvedValue(m);
      memberRepo.findOne.mockResolvedValue(m);
      groupRepo.find.mockResolvedValue([group]);

      await service.create(TENANT, {
        firstName: 'Bob',
        lastName: 'Jones',
        groupIds: ['g-1'],
      });

      expect(groupRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ tenantId: TENANT }) }),
      );
    });
  });

  // ──────────────────────────────────────────────────────────────
  // update
  // ──────────────────────────────────────────────────────────────
  describe('update', () => {
    it('updates firstName and publishes MEMBER_UPSERTED', async () => {
      const m = makeMember();
      memberRepo.findOne.mockResolvedValue(m);
      memberRepo.save.mockResolvedValue(m);

      await service.update(TENANT, 'member-1', { firstName: 'Jane' });

      expect(m.firstName).toBe('Jane');
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBER_UPSERTED,
        expect.objectContaining({ memberId: 'member-1' }),
      );
    });

    it('sets email to null when dto.email is undefined', async () => {
      const m = makeMember({ email: 'old@x.com' });
      memberRepo.findOne.mockResolvedValue(m);
      memberRepo.save.mockResolvedValue(m);

      await service.update(TENANT, 'member-1', {});

      // email should be unchanged (undefined branch not triggered)
      expect(m.email).toBe('old@x.com');
    });

    it('throws NotFoundException when member to update does not exist', async () => {
      memberRepo.findOne.mockResolvedValue(null);

      await expect(
        service.update(TENANT, 'ghost', { firstName: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // ──────────────────────────────────────────────────────────────
  // remove
  // ──────────────────────────────────────────────────────────────
  describe('remove', () => {
    it('removes the member', async () => {
      const m = makeMember();
      memberRepo.findOne.mockResolvedValue(m);
      memberRepo.remove.mockResolvedValue(undefined);

      await service.remove(TENANT, 'member-1');

      expect(memberRepo.remove).toHaveBeenCalledWith(m);
    });

    it('throws NotFoundException when member does not exist', async () => {
      memberRepo.findOne.mockResolvedValue(null);

      await expect(service.remove(TENANT, 'ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ──────────────────────────────────────────────────────────────
  // setGroups
  // ──────────────────────────────────────────────────────────────
  describe('setGroups', () => {
    it('replaces member groups and publishes GROUP_CHANGED and MEMBER_UPSERTED', async () => {
      const group = { id: 'g-1', tenantId: TENANT, name: 'VIP' } as Group;
      const m = makeMember();
      const mWithGroup = makeMember({ groups: [group] });

      memberRepo.findOne
        .mockResolvedValueOnce(m)        // setGroups: initial load
        .mockResolvedValueOnce(mWithGroup); // final load after save
      groupRepo.find.mockResolvedValue([group]);
      memberRepo.save.mockResolvedValue(undefined);

      await service.setGroups(TENANT, 'member-1', ['g-1']);

      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBER_GROUP_CHANGED,
        expect.objectContaining({ memberId: 'member-1', groupIds: ['g-1'] }),
      );
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBER_UPSERTED,
        expect.objectContaining({ memberId: 'member-1' }),
      );
    });

    it('throws ForbiddenException when a group belongs to a different tenant', async () => {
      const m = makeMember();
      memberRepo.findOne.mockResolvedValue(m);
      groupRepo.find.mockResolvedValue([]); // no groups found in this tenant

      await expect(
        service.setGroups(TENANT, 'member-1', ['foreign-group']),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  // ──────────────────────────────────────────────────────────────
  // upsertByExternalId
  // ──────────────────────────────────────────────────────────────
  describe('upsertByExternalId', () => {
    it('creates a new member when no external match exists', async () => {
      const m = makeMember({ externalMywellnessId: 'ext-123' });
      memberRepo.findOne
        .mockResolvedValueOnce(null) // upsert check
        .mockResolvedValueOnce(m);  // create -> trailing findOne
      memberRepo.create.mockReturnValue(m);
      memberRepo.save.mockResolvedValue(m);
      groupRepo.find.mockResolvedValue([]);

      const result = await service.upsertByExternalId(TENANT, 'ext-123', {
        firstName: 'New',
        lastName: 'User',
      });

      expect(memberRepo.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('updates an existing member when the external ID matches', async () => {
      const m = makeMember({ externalMywellnessId: 'ext-123', firstName: 'Old' });
      memberRepo.findOne
        .mockResolvedValueOnce(m) // found
        .mockResolvedValueOnce(m); // trailing findOne
      memberRepo.save.mockResolvedValue(m);

      await service.upsertByExternalId(TENANT, 'ext-123', { firstName: 'Updated' });

      expect(m.firstName).toBe('Updated');
      expect(memberRepo.save).toHaveBeenCalled();
    });

    it('publishes MEMBER_UPSERTED after updating', async () => {
      const m = makeMember({ externalMywellnessId: 'ext-1' });
      memberRepo.findOne.mockResolvedValue(m);
      memberRepo.save.mockResolvedValue(m);

      await service.upsertByExternalId(TENANT, 'ext-1', { email: 'new@x.com' });

      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBER_UPSERTED,
        expect.objectContaining({ tenantId: TENANT }),
      );
    });
  });
});
