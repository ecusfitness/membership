import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { PlanAccessWindow } from '../entities/plan-access-window.entity';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

@Injectable()
export class PlanService {
  constructor(
    @InjectRepository(MembershipPlan)
    private readonly plans: Repository<MembershipPlan>,
    @InjectRepository(PlanAccessWindow)
    private readonly windows: Repository<PlanAccessWindow>,
  ) {}

  async create(tenantId: string, dto: CreatePlanDto): Promise<MembershipPlan> {
    const plan = this.plans.create({
      tenantId,
      name: dto.name,
      durationType: dto.durationType,
      durationDays: dto.durationDays ?? null,
      maxVisits: dto.maxVisits ?? null,
      minAge: dto.minAge ?? null,
      maxAge: dto.maxAge ?? null,
    });
    await this.plans.save(plan);
    if (dto.accessWindows?.length) {
      for (const w of dto.accessWindows) {
        await this.windows.save(
          this.windows.create({
            planId: plan.id,
            dayOfWeek: w.dayOfWeek,
            startTime: w.startTime,
            endTime: w.endTime,
          }),
        );
      }
    }
    return this.findOne(tenantId, plan.id);
  }

  list(tenantId: string): Promise<MembershipPlan[]> {
    return this.plans.find({
      where: { tenantId },
      relations: ['accessWindows'],
      order: { name: 'ASC' },
    });
  }

  async findOne(tenantId: string, id: string): Promise<MembershipPlan> {
    const p = await this.plans.findOne({
      where: { id, tenantId },
      relations: ['accessWindows'],
    });
    if (!p) {
      throw new NotFoundException('Plan not found');
    }
    return p;
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdatePlanDto,
  ): Promise<MembershipPlan> {
    const p = await this.findOne(tenantId, id);
    if (dto.name !== undefined) p.name = dto.name;
    if (dto.durationType !== undefined) p.durationType = dto.durationType;
    if (dto.durationDays !== undefined) p.durationDays = dto.durationDays ?? null;
    if (dto.maxVisits !== undefined) p.maxVisits = dto.maxVisits ?? null;
    if (dto.minAge !== undefined) p.minAge = dto.minAge ?? null;
    if (dto.maxAge !== undefined) p.maxAge = dto.maxAge ?? null;
    await this.plans.save(p);
    if (dto.accessWindows) {
      await this.windows.delete({ planId: p.id });
      for (const w of dto.accessWindows) {
        await this.windows.save(
          this.windows.create({
            planId: p.id,
            dayOfWeek: w.dayOfWeek,
            startTime: w.startTime,
            endTime: w.endTime,
          }),
        );
      }
    }
    return this.findOne(tenantId, id);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const p = await this.findOne(tenantId, id);
    await this.plans.remove(p);
  }
}
