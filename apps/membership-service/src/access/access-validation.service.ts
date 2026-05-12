import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MemberMembership } from '../entities/member-membership.entity';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { MemberClientService } from '../member/member-client.service';

export type DenyReason =
  | 'no_active_membership'
  | 'outside_access_window'
  | 'age_not_allowed'
  | 'membership_paused'
  | 'expired'
  | 'visit_limit_reached'
  | 'member_inactive';

export interface ValidationResult {
  allowed: boolean;
  reason?: DenyReason;
  membershipId?: string;
}

@Injectable()
export class AccessValidationService {
  constructor(
    @InjectRepository(MemberMembership)
    private readonly memberships: Repository<MemberMembership>,
    private readonly members: MemberClientService,
  ) {}

  async validateAccess(
    tenantId: string,
    memberId: string,
    at: Date,
    authorization: string,
    tenantTimezone = 'UTC',
  ): Promise<ValidationResult> {
    const member = await this.members
      .getSummary(memberId, authorization)
      .catch(() => null);
    if (!member || member.tenantId !== tenantId) {
      return { allowed: false, reason: 'member_inactive' };
    }
    if (member.status !== 'active') {
      return { allowed: false, reason: 'member_inactive' };
    }

    const row = await this.memberships.findOne({
      where: { tenantId, memberId, status: 'active' },
      relations: ['plan', 'plan.accessWindows', 'pauses'],
      order: { endAt: 'DESC' },
    });

    if (!row) {
      return { allowed: false, reason: 'no_active_membership' };
    }

    if (row.endAt <= at) {
      return { allowed: false, reason: 'expired', membershipId: row.id };
    }

    if (row.startAt > at) {
      return { allowed: false, reason: 'expired', membershipId: row.id };
    }

    if (this.isPaused(row, at)) {
      return { allowed: false, reason: 'membership_paused', membershipId: row.id };
    }

    const plan = row.plan as MembershipPlan;
    if (plan.minAge != null || plan.maxAge != null) {
      const age = this.ageAtDate(member.dateOfBirth, at);
      if (age == null) {
        return { allowed: false, reason: 'age_not_allowed', membershipId: row.id };
      }
      if (plan.minAge != null && age < plan.minAge) {
        return { allowed: false, reason: 'age_not_allowed', membershipId: row.id };
      }
      if (plan.maxAge != null && age > plan.maxAge) {
        return { allowed: false, reason: 'age_not_allowed', membershipId: row.id };
      }
    }

    if (
      plan.maxVisits != null &&
      plan.maxVisits > 0 &&
      row.visitsUsed >= plan.maxVisits
    ) {
      return { allowed: false, reason: 'visit_limit_reached', membershipId: row.id };
    }

    if (plan.accessWindows?.length) {
      if (!this.inAccessWindow(plan, at, tenantTimezone)) {
        return { allowed: false, reason: 'outside_access_window', membershipId: row.id };
      }
    }

    return { allowed: true, membershipId: row.id };
  }

  private isPaused(m: MemberMembership, at: Date): boolean {
    return (m.pauses ?? []).some((p) => p.startsAt <= at && p.endsAt >= at);
  }

  private ageAtDate(dob: string | null, at: Date): number | null {
    if (!dob) {
      return null;
    }
    const birth = new Date(dob + 'T12:00:00Z');
    if (Number.isNaN(birth.getTime())) {
      return null;
    }
    let age = at.getUTCFullYear() - birth.getUTCFullYear();
    const m = at.getUTCMonth() - birth.getUTCMonth();
    if (m < 0 || (m === 0 && at.getUTCDate() < birth.getUTCDate())) {
      age--;
    }
    return age;
  }

  private inAccessWindow(
    plan: MembershipPlan,
    at: Date,
    tz: string,
  ): boolean {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(at);
    const weekday = parts.find((p) => p.type === 'weekday')?.value;
    const hour = parts.find((p) => p.type === 'hour')?.value;
    const minute = parts.find((p) => p.type === 'minute')?.value;
    if (!weekday || hour == null || minute == null) {
      return false;
    }
    const dayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dow = dayMap[weekday];
    if (dow === undefined) {
      return false;
    }
    const nowMin = parseInt(hour, 10) * 60 + parseInt(minute, 10);
    const windows = plan.accessWindows.filter((w) => w.dayOfWeek === dow);
    if (!windows.length) {
      return false;
    }
    return windows.some((w) => {
      const [sh, sm] = w.startTime.split(':').map(Number);
      const [eh, em] = w.endTime.split(':').map(Number);
      const start = sh * 60 + sm;
      const end = eh * 60 + em;
      return nowMin >= start && nowMin <= end;
    });
  }
}
