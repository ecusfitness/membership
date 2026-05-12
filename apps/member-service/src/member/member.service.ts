import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  EVENT_TOPICS,
  MemberGroupChangedPayload,
  MemberUpsertedPayload,
} from '@membership/shared';
import { Member } from '../entities/member.entity';
import { Group } from '../entities/group.entity';
import { KafkaPublisherService } from '../kafka/kafka-publisher.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class MemberService {
  constructor(
    @InjectRepository(Member) private readonly members: Repository<Member>,
    @InjectRepository(Group) private readonly groups: Repository<Group>,
    private readonly bus: KafkaPublisherService,
  ) {}

  async create(tenantId: string, dto: CreateMemberDto): Promise<Member> {
    let groupEntities: Group[] = [];
    if (dto.groupIds?.length) {
      groupEntities = await this.groups.find({
        where: { id: In(dto.groupIds), tenantId },
      });
      if (groupEntities.length !== dto.groupIds.length) {
        throw new ForbiddenException('One or more groups not in tenant');
      }
    }
    const m = this.members.create({
      tenantId,
      externalMywellnessId: dto.externalMywellnessId ?? null,
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email ?? null,
      dateOfBirth: dto.dateOfBirth ?? null,
      status: dto.status ?? 'active',
      groups: groupEntities,
    });
    await this.members.save(m);
    const saved = await this.findOne(tenantId, m.id);
    await this.emitUpserted(tenantId, saved);
    return saved;
  }

  async upsertByExternalId(
    tenantId: string,
    externalMywellnessId: string,
    partial: Partial<CreateMemberDto>,
  ): Promise<Member> {
    let m = await this.members.findOne({
      where: { tenantId, externalMywellnessId },
      relations: ['groups'],
    });
    if (!m) {
      return this.create(tenantId, {
        externalMywellnessId,
        firstName: partial.firstName ?? 'Unknown',
        lastName: partial.lastName ?? '',
        email: partial.email,
        dateOfBirth: partial.dateOfBirth,
        groupIds: partial.groupIds,
        status: partial.status,
      });
    }
    if (partial.firstName !== undefined) m.firstName = partial.firstName;
    if (partial.lastName !== undefined) m.lastName = partial.lastName;
    if (partial.email !== undefined) m.email = partial.email ?? null;
    if (partial.dateOfBirth !== undefined) m.dateOfBirth = partial.dateOfBirth ?? null;
    if (partial.status !== undefined) m.status = partial.status ?? m.status;
    await this.members.save(m);
    if (partial.groupIds) {
      await this.setGroups(tenantId, m.id, partial.groupIds);
      m = await this.findOne(tenantId, m.id);
    } else {
      m = await this.findOne(tenantId, m.id);
    }
    await this.emitUpserted(tenantId, m);
    return m;
  }

  list(tenantId: string): Promise<Member[]> {
    return this.members.find({
      where: { tenantId },
      relations: ['groups'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(tenantId: string, id: string): Promise<Member> {
    const m = await this.members.findOne({
      where: { id, tenantId },
      relations: ['groups'],
    });
    if (!m) {
      throw new NotFoundException('Member not found');
    }
    return m;
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateMemberDto,
  ): Promise<Member> {
    const m = await this.findOne(tenantId, id);
    if (dto.firstName !== undefined) m.firstName = dto.firstName;
    if (dto.lastName !== undefined) m.lastName = dto.lastName;
    if (dto.email !== undefined) m.email = dto.email ?? null;
    if (dto.dateOfBirth !== undefined) m.dateOfBirth = dto.dateOfBirth ?? null;
    if (dto.status !== undefined) m.status = dto.status;
    await this.members.save(m);
    if (dto.groupIds) {
      await this.setGroups(tenantId, id, dto.groupIds);
    }
    const out = await this.findOne(tenantId, id);
    await this.emitUpserted(tenantId, out);
    return out;
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const m = await this.findOne(tenantId, id);
    await this.members.remove(m);
  }

  async setGroups(
    tenantId: string,
    memberId: string,
    groupIds: string[],
  ): Promise<Member> {
    const m = await this.findOne(tenantId, memberId);
    const gs = await this.groups.find({
      where: { id: In(groupIds), tenantId },
    });
    if (gs.length !== groupIds.length) {
      throw new ForbiddenException('One or more groups not in tenant');
    }
    m.groups = gs;
    await this.members.save(m);
    const out = await this.findOne(tenantId, memberId);
    const payload: MemberGroupChangedPayload = {
      tenantId,
      memberId,
      groupIds: out.groups.map((g) => g.id),
    };
    await this.bus.publish(EVENT_TOPICS.MEMBER_GROUP_CHANGED, payload);
    await this.emitUpserted(tenantId, out);
    return out;
  }

  private async emitUpserted(tenantId: string, m: Member): Promise<void> {
    const payload: MemberUpsertedPayload = {
      tenantId,
      memberId: m.id,
      externalMywellnessId: m.externalMywellnessId,
      email: m.email,
    };
    await this.bus.publish(EVENT_TOPICS.MEMBER_UPSERTED, payload);
  }
}
