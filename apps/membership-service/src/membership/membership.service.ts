import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, LessThan, Repository } from 'typeorm';
import {
  EVENT_TOPICS,
  MembershipActivatedPayload,
  MembershipExpiredPayload,
  MembershipPausedPayload,
  VisitConsumedPayload,
} from '@membership/shared';
import { MemberMembership } from '../entities/member-membership.entity';
import { MembershipPause } from '../entities/membership-pause.entity';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { PlanService } from '../plan/plan.service';
import { KafkaPublisherService } from '../kafka/kafka-publisher.service';
import { AssignMembershipDto } from './dto/assign-membership.dto';
import { PauseMembershipDto } from './dto/pause-membership.dto';

@Injectable()
export class MembershipService {
  constructor(
    @InjectRepository(MemberMembership)
    private readonly memberships: Repository<MemberMembership>,
    @InjectRepository(MembershipPause)
    private readonly pauses: Repository<MembershipPause>,
    private readonly plans: PlanService,
    private readonly bus: KafkaPublisherService,
  ) {}

  async assign(
    tenantId: string,
    dto: AssignMembershipDto,
  ): Promise<MemberMembership> {
    const existing = await this.memberships.findOne({
      where: { tenantId, memberId: dto.memberId, status: 'active' },
    });
    if (existing) {
      throw new ConflictException('Member already has an active membership');
    }
    const plan = await this.plans.findOne(tenantId, dto.planId);
    const startAt = dto.startAt ? new Date(dto.startAt) : new Date();
    const endAt = this.computeEndAt(plan, startAt);
    const m = this.memberships.create({
      tenantId,
      memberId: dto.memberId,
      planId: plan.id,
      startAt,
      endAt,
      status: 'active',
      visitsUsed: 0,
    });
    await this.memberships.save(m);
    const saved = await this.loadOne(tenantId, m.id);
    const payload: MembershipActivatedPayload = {
      tenantId,
      memberId: dto.memberId,
      membershipId: saved.id,
      planId: plan.id,
    };
    await this.bus.publish(EVENT_TOPICS.MEMBERSHIP_ACTIVATED, payload);
    return saved;
  }

  listForMember(tenantId: string, memberId: string): Promise<MemberMembership[]> {
    return this.memberships.find({
      where: { tenantId, memberId },
      relations: ['plan', 'plan.accessWindows', 'pauses'],
      order: { createdAt: 'DESC' },
    });
  }

  async loadOne(tenantId: string, id: string): Promise<MemberMembership> {
    const m = await this.memberships.findOne({
      where: { id, tenantId },
      relations: ['plan', 'plan.accessWindows', 'pauses'],
    });
    if (!m) {
      throw new NotFoundException('Membership not found');
    }
    return m;
  }

  async pause(
    tenantId: string,
    membershipId: string,
    dto: PauseMembershipDto,
  ): Promise<MemberMembership> {
    const m = await this.loadOne(tenantId, membershipId);
    if (m.status !== 'active') {
      throw new ConflictException('Membership not active');
    }
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    await this.pauses.save(
      this.pauses.create({
        membershipId: m.id,
        startsAt,
        endsAt,
        reason: dto.reason ?? null,
      }),
    );
    await this.bus.publish(EVENT_TOPICS.MEMBERSHIP_PAUSED, {
      tenantId,
      membershipId: m.id,
      reason: dto.reason,
    } satisfies MembershipPausedPayload);
    return this.loadOne(tenantId, membershipId);
  }

  async resume(tenantId: string, membershipId: string): Promise<MemberMembership> {
    const m = await this.loadOne(tenantId, membershipId);
    if (m.status !== 'active') {
      throw new ConflictException('Membership not active');
    }
    const now = new Date();
    const activePauses = await this.pauses.find({
      where: { membershipId: m.id },
    });
    for (const p of activePauses) {
      if (p.startsAt <= now && p.endsAt >= now) {
        p.endsAt = now;
        await this.pauses.save(p);
      }
    }
    const payload: MembershipActivatedPayload = {
      tenantId,
      memberId: m.memberId,
      membershipId: m.id,
      planId: m.planId,
    };
    await this.bus.publish(EVENT_TOPICS.MEMBERSHIP_ACTIVATED, payload);
    return this.loadOne(tenantId, membershipId);
  }

  async cancel(tenantId: string, membershipId: string): Promise<void> {
    const m = await this.loadOne(tenantId, membershipId);
    m.status = 'cancelled';
    await this.memberships.save(m);
  }

  async recordVisit(
    tenantId: string,
    membershipId: string,
  ): Promise<MemberMembership> {
    const m = await this.loadOne(tenantId, membershipId);
    if (m.status !== 'active') {
      throw new ConflictException('Membership not active');
    }
    const max = m.plan.maxVisits;
    if (max != null && max > 0 && m.visitsUsed >= max) {
      throw new ConflictException('Visit limit reached');
    }
    m.visitsUsed += 1;
    await this.memberships.save(m);
    const remaining =
      max != null && max > 0 ? Math.max(0, max - m.visitsUsed) : null;
    await this.bus.publish(EVENT_TOPICS.VISIT_CONSUMED, {
      tenantId,
      memberId: m.memberId,
      membershipId: m.id,
      visitsRemaining: remaining,
    } satisfies VisitConsumedPayload);
    if (max != null && max > 0 && m.visitsUsed >= max) {
      m.status = 'expired';
      await this.memberships.save(m);
      await this.bus.publish(EVENT_TOPICS.MEMBERSHIP_EXPIRED, {
        tenantId,
        membershipId: m.id,
        reason: 'visits',
      } satisfies MembershipExpiredPayload);
    }
    return this.loadOne(tenantId, membershipId);
  }

  async expireDue(tenantId?: string): Promise<number> {
    const where: FindOptionsWhere<MemberMembership> = {
      status: 'active',
      endAt: LessThan(new Date()),
    };
    if (tenantId) {
      where.tenantId = tenantId;
    }
    const due = await this.memberships.find({ where });
    for (const m of due) {
      m.status = 'expired';
      await this.memberships.save(m);
      await this.bus.publish(EVENT_TOPICS.MEMBERSHIP_EXPIRED, {
        tenantId: m.tenantId,
        membershipId: m.id,
        reason: 'time',
      } satisfies MembershipExpiredPayload);
    }
    return due.length;
  }

  private computeEndAt(plan: MembershipPlan, start: Date): Date {
    const end = new Date(start);
    if (plan.durationType === 'monthly') {
      end.setUTCDate(end.getUTCDate() + 30);
    } else if (plan.durationType === 'annual') {
      end.setUTCDate(end.getUTCDate() + 365);
    } else {
      const days = plan.durationDays ?? 30;
      end.setUTCDate(end.getUTCDate() + days);
    }
    return end;
  }
}
