import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PlanService } from './plan.service';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { PlanAccessWindow } from '../entities/plan-access-window.entity';

const makeMockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
  delete: jest.fn(),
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
    memberships: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as unknown as MembershipPlan;
}

describe('PlanService', () => {
  let service: PlanService;
  let planRepo: ReturnType<typeof makeMockRepo>;
  let windowRepo: ReturnType<typeof makeMockRepo>;

  beforeEach(async () => {
    planRepo = makeMockRepo();
    windowRepo = makeMockRepo();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlanService,
        { provide: getRepositoryToken(MembershipPlan), useValue: planRepo },
        { provide: getRepositoryToken(PlanAccessWindow), useValue: windowRepo },
      ],
    }).compile();

    service = module.get(PlanService);
  });

  describe('create', () => {
    it('saves a plan and returns it with relations', async () => {
      const plan = makePlan();
      planRepo.create.mockReturnValue(plan);
      planRepo.save.mockResolvedValue(plan);
      planRepo.findOne.mockResolvedValue(plan);

      const result = await service.create(TENANT, {
        name: 'Monthly Basic',
        durationType: 'monthly',
      });

      expect(planRepo.save).toHaveBeenCalledWith(plan);
      expect(result).toBe(plan);
    });

    it('persists access windows when provided', async () => {
      const plan = makePlan({ id: 'plan-2' });
      planRepo.create.mockReturnValue(plan);
      planRepo.save.mockResolvedValue(plan);
      planRepo.findOne.mockResolvedValue(plan);
      windowRepo.create.mockImplementation((d: any) => d);
      windowRepo.save.mockResolvedValue({});

      await service.create(TENANT, {
        name: 'Weekday Plan',
        durationType: 'monthly',
        accessWindows: [{ dayOfWeek: 1, startTime: '08:00', endTime: '20:00' }],
      });

      expect(windowRepo.save).toHaveBeenCalledTimes(1);
      expect(windowRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ dayOfWeek: 1, startTime: '08:00' }),
      );
    });

    it('does not call windowRepo when no accessWindows are provided', async () => {
      const plan = makePlan();
      planRepo.create.mockReturnValue(plan);
      planRepo.save.mockResolvedValue(plan);
      planRepo.findOne.mockResolvedValue(plan);

      await service.create(TENANT, { name: 'Simple', durationType: 'annual' });

      expect(windowRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns the plan when found', async () => {
      const plan = makePlan();
      planRepo.findOne.mockResolvedValue(plan);

      await expect(service.findOne(TENANT, 'plan-1')).resolves.toBe(plan);
    });

    it('throws NotFoundException when plan does not exist', async () => {
      planRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne(TENANT, 'ghost')).rejects.toThrow(NotFoundException);
    });
  });

  describe('list', () => {
    it('returns plans ordered by name ASC', async () => {
      const plans = [makePlan({ name: 'Annual' }), makePlan({ name: 'Monthly' })];
      planRepo.find.mockResolvedValue(plans);

      const result = await service.list(TENANT);

      expect(planRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ order: { name: 'ASC' } }),
      );
      expect(result).toBe(plans);
    });
  });

  describe('update', () => {
    it('patches plan fields and replaces access windows', async () => {
      const plan = makePlan();
      planRepo.findOne.mockResolvedValue(plan);
      planRepo.save.mockResolvedValue(plan);
      windowRepo.delete.mockResolvedValue(undefined);
      windowRepo.create.mockImplementation((d: any) => d);
      windowRepo.save.mockResolvedValue({});

      await service.update(TENANT, 'plan-1', {
        name: 'Updated',
        maxVisits: 10,
        accessWindows: [{ dayOfWeek: 2, startTime: '09:00', endTime: '18:00' }],
      });

      expect(plan.name).toBe('Updated');
      expect(plan.maxVisits).toBe(10);
      expect(windowRepo.delete).toHaveBeenCalledWith({ planId: plan.id });
      expect(windowRepo.save).toHaveBeenCalled();
    });

    it('throws NotFoundException when plan does not exist', async () => {
      planRepo.findOne.mockResolvedValue(null);

      await expect(service.update(TENANT, 'ghost', { name: 'X' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('removes the plan', async () => {
      const plan = makePlan();
      planRepo.findOne.mockResolvedValue(plan);
      planRepo.remove.mockResolvedValue(undefined);

      await service.remove(TENANT, 'plan-1');

      expect(planRepo.remove).toHaveBeenCalledWith(plan);
    });
  });
});
