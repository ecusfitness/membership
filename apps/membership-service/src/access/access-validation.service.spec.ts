import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccessValidationService } from './access-validation.service';
import { MemberMembership } from '../entities/member-membership.entity';
import { MemberClientService } from '../member/member-client.service';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { MembershipPause } from '../entities/membership-pause.entity';

const TENANT = 'tenant-1';
const MEMBER = 'member-1';
const NOW = new Date('2025-06-15T10:00:00Z'); // Sunday 10:00 UTC

function makePlan(overrides: Partial<MembershipPlan> = {}): MembershipPlan {
  return {
    id: 'plan-1',
    tenantId: TENANT,
    durationType: 'monthly',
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
    memberId: MEMBER,
    plan: makePlan(),
    startAt: new Date('2025-01-01'),
    endAt: new Date('2026-01-01'),
    status: 'active',
    visitsUsed: 0,
    pauses: [],
    ...overrides,
  } as unknown as MemberMembership;
}

function activeMember() {
  return { id: MEMBER, tenantId: TENANT, status: 'active', dateOfBirth: null };
}

describe('AccessValidationService', () => {
  let service: AccessValidationService;
  let membershipRepo: { findOne: jest.Mock };
  let memberClient: { getSummary: jest.Mock };

  beforeEach(async () => {
    membershipRepo = { findOne: jest.fn() };
    memberClient = { getSummary: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccessValidationService,
        { provide: getRepositoryToken(MemberMembership), useValue: membershipRepo },
        { provide: MemberClientService, useValue: memberClient },
      ],
    }).compile();

    service = module.get(AccessValidationService);
  });

  const validate = (overrides: { at?: Date; tz?: string } = {}) =>
    service.validateAccess(
      TENANT,
      MEMBER,
      overrides.at ?? NOW,
      'Bearer test-token',
      overrides.tz ?? 'UTC',
    );

  // ──────────────────────────────────────────────────────────────
  // Member checks
  // ──────────────────────────────────────────────────────────────
  it('denies when member service returns null', async () => {
    memberClient.getSummary.mockRejectedValue(new Error('unreachable'));

    const result = await validate();

    expect(result).toEqual({ allowed: false, reason: 'member_inactive' });
  });

  it('denies when member.status is not active', async () => {
    memberClient.getSummary.mockResolvedValue({ ...activeMember(), status: 'inactive' });

    const result = await validate();

    expect(result).toEqual({ allowed: false, reason: 'member_inactive' });
  });

  it('denies when member belongs to a different tenant', async () => {
    memberClient.getSummary.mockResolvedValue({
      ...activeMember(),
      tenantId: 'other-tenant',
    });

    const result = await validate();

    expect(result).toEqual({ allowed: false, reason: 'member_inactive' });
  });

  // ──────────────────────────────────────────────────────────────
  // Membership checks
  // ──────────────────────────────────────────────────────────────
  it('denies when no active membership is found', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    membershipRepo.findOne.mockResolvedValue(null);

    const result = await validate();

    expect(result).toEqual({ allowed: false, reason: 'no_active_membership' });
  });

  it('denies when the membership has expired (endAt in the past)', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({ endAt: new Date('2020-01-01') }),
    );

    const result = await validate();

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('expired');
  });

  it('denies when the membership has not started yet (startAt in the future)', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({ startAt: new Date('2099-01-01') }),
    );

    const result = await validate();

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('expired');
  });

  // ──────────────────────────────────────────────────────────────
  // Pause check
  // ──────────────────────────────────────────────────────────────
  it('denies when the membership is currently paused', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    const pause: MembershipPause = {
      id: 'p-1',
      membershipId: 'ms-1',
      startsAt: new Date('2025-06-01'),
      endsAt: new Date('2025-06-30'),
      reason: 'injury',
      createdAt: new Date(),
    } as MembershipPause;
    membershipRepo.findOne.mockResolvedValue(makeMembership({ pauses: [pause] }));

    const result = await validate();

    expect(result).toEqual({ allowed: false, reason: 'membership_paused', membershipId: 'ms-1' });
  });

  // ──────────────────────────────────────────────────────────────
  // Age check
  // ──────────────────────────────────────────────────────────────
  it('denies when member is too young for the plan', async () => {
    memberClient.getSummary.mockResolvedValue({
      ...activeMember(),
      dateOfBirth: '2010-01-01', // ~15 years old at NOW
    });
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({ plan: makePlan({ minAge: 18 }) }),
    );

    const result = await validate();

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('age_not_allowed');
  });

  it('denies when member is too old for the plan', async () => {
    memberClient.getSummary.mockResolvedValue({
      ...activeMember(),
      dateOfBirth: '1950-01-01', // ~75 years old
    });
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({ plan: makePlan({ maxAge: 60 }) }),
    );

    const result = await validate();

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('age_not_allowed');
  });

  it('denies when dateOfBirth is null but plan has age restrictions', async () => {
    memberClient.getSummary.mockResolvedValue({ ...activeMember(), dateOfBirth: null });
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({ plan: makePlan({ minAge: 18 }) }),
    );

    const result = await validate();

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('age_not_allowed');
  });

  // ──────────────────────────────────────────────────────────────
  // Visit limit
  // ──────────────────────────────────────────────────────────────
  it('denies when the visit limit has been reached', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({ visitsUsed: 10, plan: makePlan({ maxVisits: 10 }) }),
    );

    const result = await validate();

    expect(result).toEqual({
      allowed: false,
      reason: 'visit_limit_reached',
      membershipId: 'ms-1',
    });
  });

  // ──────────────────────────────────────────────────────────────
  // Access windows
  // ──────────────────────────────────────────────────────────────
  it('denies when the request is outside the allowed access window', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    // NOW = Sunday 10:00 UTC; window only covers Monday
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({
        plan: makePlan({
          accessWindows: [
            { id: 'w-1', planId: 'plan-1', dayOfWeek: 1, startTime: '06:00', endTime: '22:00' },
          ] as any,
        }),
      }),
    );

    const result = await validate();

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('outside_access_window');
  });

  it('allows when the request is inside the access window', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    // NOW = Sunday (day 0) 10:00 UTC
    membershipRepo.findOne.mockResolvedValue(
      makeMembership({
        plan: makePlan({
          accessWindows: [
            { id: 'w-1', planId: 'plan-1', dayOfWeek: 0, startTime: '06:00', endTime: '22:00' },
          ] as any,
        }),
      }),
    );

    const result = await validate();

    expect(result.allowed).toBe(true);
  });

  // ──────────────────────────────────────────────────────────────
  // Happy path
  // ──────────────────────────────────────────────────────────────
  it('allows access when all checks pass', async () => {
    memberClient.getSummary.mockResolvedValue(activeMember());
    membershipRepo.findOne.mockResolvedValue(makeMembership());

    const result = await validate();

    expect(result).toEqual({ allowed: true, membershipId: 'ms-1' });
  });
});
