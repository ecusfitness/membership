import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PlanAccessWindow } from './plan-access-window.entity';
import { MemberMembership } from './member-membership.entity';

export type DurationType = 'monthly' | 'annual' | 'custom';

@Entity('membership_plans')
export class MembershipPlan {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  tenantId!: string;

  @Column()
  name!: string;

  @Column({ type: 'varchar' })
  durationType!: DurationType;

  /** Used when durationType is custom */
  @Column({ type: 'int', nullable: true })
  durationDays!: number | null;

  @Column({ type: 'int', nullable: true })
  maxVisits!: number | null;

  @Column({ type: 'int', nullable: true })
  minAge!: number | null;

  @Column({ type: 'int', nullable: true })
  maxAge!: number | null;

  @OneToMany(() => PlanAccessWindow, (w) => w.plan, { cascade: true })
  accessWindows!: PlanAccessWindow[];

  @OneToMany(() => MemberMembership, (m) => m.plan)
  memberships!: MemberMembership[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
