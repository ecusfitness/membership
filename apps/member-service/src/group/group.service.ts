import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from '../entities/group.entity';

@Injectable()
export class GroupService {
  constructor(
    @InjectRepository(Group) private readonly groups: Repository<Group>,
  ) {}

  create(tenantId: string, name: string): Promise<Group> {
    return this.groups.save(this.groups.create({ tenantId, name }));
  }

  list(tenantId: string): Promise<Group[]> {
    return this.groups.find({
      where: { tenantId },
      order: { name: 'ASC' },
    });
  }

  async findOne(tenantId: string, id: string): Promise<Group> {
    const g = await this.groups.findOne({ where: { id, tenantId } });
    if (!g) {
      throw new NotFoundException('Group not found');
    }
    return g;
  }

  async update(tenantId: string, id: string, name: string): Promise<Group> {
    const g = await this.findOne(tenantId, id);
    g.name = name;
    return this.groups.save(g);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const g = await this.findOne(tenantId, id);
    await this.groups.remove(g);
  }
}
