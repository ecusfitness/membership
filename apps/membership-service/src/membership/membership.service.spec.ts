import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MembershipService } from './membership.service';
import { MemberMembership } from '../entities/member-membership.entity';
import { MembershipPause } from '../entities/membership-pause.entity';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { PlanService } from '../plan/plan.service';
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

function makePlan(overrides: Partial<MembershipPlan> = {}): MembershipPlan {
  return {
    id: 'plan-1',
    tenantId: TENANT,
    name: 'Monthly Basic',
    durationType: 'monthly',
    durationDays: null,
    maxVisits: null,
    minAge: null,
    maxAge: null,
    accessWindows: [],
    ...overrides,
  } as unknown as MembershipPlan;
}

function makeMembership(overrides: Partial<MemberMembership> = {}): MemberMembership {
  return {
    id: 'ms-1',
    tenantId: TENANT,
    memberId: 'member-1',
    planId: 'plan-1',
    plan: makePlan(),
    startAt: new Date('2025-01-01'),
    endAt: new Date('2025-12-31'),
    status: 'active',
    visitsUsed: 0,
    pauses: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as MemberMembership;
}

describe('MembershipService', () => {
  let service: MembershipService;
  let membershipRepo: ReturnType<typeof makeMockRepo>;
  let pauseRepo: ReturnType<typeof makeMockRepo>;
  let planService: { findOne: jest.Mock };
  let bus: { publish: jest.Mock };

  beforeEach(async () => {
    membershipRepo = makeMockRepo();
    pauseRepo = makeMockRepo();
    planService = { findOne: jest.fn() };
    bus = { publish: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembershipService,
        { provide: getRepositoryToken(MemberMembership), useValue: membershipRepo },
        { provide: getRepositoryToken(MembershipPause), useValue: pauseRepo },
        { provide: PlanService, useValue: planService },
        { provide: KafkaPublisherService, useValue: bus },
      ],
    }).compile();

    service = module.get(MembershipService);
  });

  // ──────────────────────────────────────────────────────────────
  // assign
  // ──────────────────────────────────────────────────────────────
  describe('assign', () => {
    it('creates a membership and publishes MEMBERSHIP_ACTIVATED', async () => {
      const plan = makePlan();
      const ms = makeMembership();
      membershipRepo.findOne
        .mockResolvedValueOnce(null)  // no existing active membership
        .mockResolvedValueOnce(ms);  // loadOne after save
      planService.findOne.mockResolvedValue(plan);
      membershipRepo.create.mockReturnValue(ms);
      membershipRepo.save.mockResolvedValue(ms);

      const result = await service.assign(TENANT, {
        memberId: 'member-1',
        planId: 'plan-1',
      });

      expect(membershipRepo.save).toHaveBeenCalled();
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBERSHIP_ACTIVATED,
        expect.objectContaining({ tenantId: TENANT, memberId: 'member-1' }),
      );
      expect(result).toBe(ms);
    });

    it('throws ConflictException when member already has an active membership', async () => {
      membershipRepo.findOne.mockResolvedValue(makeMembership());

      await expect(
        service.assign(TENANT, { memberId: 'member-1', planId: 'plan-1' }),
      ).rejects.toThrow(ConflictException);

      expect(membershipRepo.save).not.toHaveBeenCalled();
    });

    it('computes endAt 30 days from start for monthly plans', async () => {
      const plan = makePlan({ durationType: 'monthly' });
      const ms = makeMembership();
      membershipRepo.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(ms);
      planService.findOne.mockResolvedValue(plan);
      membershipRepo.create.mockImplementation((d: any) => ({ ...ms, ...d }));
      membershipRepo.save.mockResolvedValue(ms);

      const start = new Date('2025-03-01T00:00:00Z');
      await service.assign(TENANT, {
        memberId: 'member-1',
        planId: 'plan-1',
        startAt: start.toISOString(),
      });

      const created = membershipRepo.create.mock.calls[0][0] as MemberMembership;
      const expectedEnd = new Date(start);
      expectedEnd.setUTCDate(expectedEnd.getUTCDate() + 30);
      expect(created.endAt.toISOString()).toBe(expectedEnd.toISOString());
    });

    it('computes endAt 365 days from start for annual plans', async () => {
      const plan = makePlan({ durationType: 'annual' });
      const ms = makeMembership();
      membershipRepo.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce(ms);
      planService.findOne.mockResolvedValue(plan);
      membershipRepo.create.mockImplementation((d: any) => ({ ...ms, ...d }));
      membershipRepo.save.mockResolvedValue(ms);

      const start = new Date('2025-01-01T00:00:00Z');
      await service.assign(TENANT, {
        memberId: 'member-1',
        planId: 'plan-1',
        startAt: start.toISOString(),
      });

      const created = membershipRepo.create.mock.calls[0][0] as MemberMembership;
      const expectedEnd = new Date(start);
      expectedEnd.setUTCDate(expectedEnd.getUTCDate() + 365);
      expect(created.endAt.toISOString()).toBe(expectedEnd.toISOString());
    });
  });

  // ──────────────────────────────────────────────────────────────
  // pause
  // ──────────────────────────────────────────────────────────────
  describe('pause', () => {
    it('records a pause row and publishes MEMBERSHIP_PAUSED', async () => {
      const ms = makeMembership();
      membershipRepo.findOne.mockResolvedValue(ms);
      pauseRepo.create.mockReturnValue({});
      pauseRepo.save.mockResolvedValue({});

      await service.pause(TENANT, 'ms-1', {
        startsAt: '2025-06-01',
        endsAt: '2025-06-15',
        reason: 'vacation',
      });

      expect(pauseRepo.save).toHaveBeenCalled();
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBERSHIP_PAUSED,
        expect.objectContaining({ membershipId: 'ms-1', reason: 'vacation' }),
      );
    });

    it('throws ConflictException when membership is not active', async () => {
      membershipRepo.findOne.mockResolvedValue(makeMembership({ status: 'cancelled' }));

      await expect(
        service.pause(TENANT, 'ms-1', {
          startsAt: '2025-06-01',
          endsAt: '2025-06-15',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  // ──────────────────────────────────────────────────────────────
  // cancel
  // ──────────────────────────────────────────────────────────────
  describe('cancel', () => {
    it('sets status to cancelled', async () => {
      const ms = makeMembership();
      membershipRepo.findOne.mockResolvedValue(ms);
      membershipRepo.save.mockResolvedValue(ms);

      await service.cancel(TENANT, 'ms-1');

      expect(ms.status).toBe('cancelled');
      expect(membershipRepo.save).toHaveBeenCalledWith(ms);
    });

    it('throws NotFoundException when membership does not exist', async () => {
      membershipRepo.findOne.mockResolvedValue(null);

      await expect(service.cancel(TENANT, 'ghost')).rejects.toThrow(NotFoundException);
    });
  });

  // ──────────────────────────────────────────────────────────────
  // recordVisit
  // ──────────────────────────────────────────────────────────────
  describe('recordVisit', () => {
    it('increments visitsUsed and publishes VISIT_CONSUMED', async () => {
      const ms = makeMembership({ visitsUsed: 2, plan: makePlan({ maxVisits: 10 }) });
      membershipRepo.findOne.mockResolvedValue(ms);
      membershipRepo.save.mockResolvedValue(ms);

      await service.recordVisit(TENANT, 'ms-1');

      expect(ms.visitsUsed).toBe(3);
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.VISIT_CONSUMED,
        expect.objectContaining({ membershipId: 'ms-1', visitsRemaining: 7 }),
      );
    });

    it('expires the membership and publishes MEMBERSHIP_EXPIRED when limit is reached', async () => {
      const ms = makeMembership({ visitsUsed: 9, plan: makePlan({ maxVisits: 10 }) });
      membershipRepo.findOne.mockResolvedValue(ms);
      membershipRepo.save.mockResolvedValue(ms);

      await service.recordVisit(TENANT, 'ms-1');

      expect(ms.status).toBe('expired');
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBERSHIP_EXPIRED,
        expect.objectContaining({ reason: 'visits', membershipId: 'ms-1' }),
      );
    });

    it('throws ConflictException when the visit limit is already reached', async () => {
      const ms = makeMembership({ visitsUsed: 10, plan: makePlan({ maxVisits: 10 }) });
      membershipRepo.findOne.mockResolvedValue(ms);

      await expect(service.recordVisit(TENANT, 'ms-1')).rejects.toThrow(ConflictException);
    });

    it('does not limit visits when plan.maxVisits is null', async () => {
      const ms = makeMembership({ visitsUsed: 999, plan: makePlan({ maxVisits: null }) });
      membershipRepo.findOne.mockResolvedValue(ms);
      membershipRepo.save.mockResolvedValue(ms);

      await service.recordVisit(TENANT, 'ms-1');

      expect(ms.visitsUsed).toBe(1000);
      expect(ms.status).toBe('active');
    });
  });

  // ──────────────────────────────────────────────────────────────
  // expireDue
  // ──────────────────────────────────────────────────────────────
  describe('expireDue', () => {
    it('expires overdue active memberships and publishes MEMBERSHIP_EXPIRED for each', async () => {
      const ms1 = makeMembership({ id: 'ms-1' });
      const ms2 = makeMembership({ id: 'ms-2' });
      membershipRepo.find.mockResolvedValue([ms1, ms2]);
      membershipRepo.save.mockResolvedValue(undefined);

      const count = await service.expireDue(TENANT);

      expect(count).toBe(2);
      expect(ms1.status).toBe('expired');
      expect(ms2.status).toBe('expired');
      expect(bus.publish).toHaveBeenCalledTimes(2);
      expect(bus.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MEMBERSHIP_EXPIRED,
        expect.objectContaining({ reason: 'time' }),
      );
    });

    it('returns 0 when no memberships are due', async () => {
      membershipRepo.find.mockResolvedValue([]);
      await expect(service.expireDue()).resolves.toBe(0);
    });
  });
});
