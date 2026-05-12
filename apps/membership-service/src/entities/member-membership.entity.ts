import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MembershipPlan } from './membership-plan.entity';
import { MembershipPause } from './membership-pause.entity';

export type MembershipInstanceStatus =
  | 'active'
  | 'paused'
  | 'expired'
  | 'cancelled';

@Entity('member_memberships')
export class MemberMembership {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  tenantId!: string;

  @Column({ type: 'uuid' })
  memberId!: string;

  @Column({ type: 'uuid' })
  planId!: string;

  @ManyToOne(() => MembershipPlan, (p) => p.memberships, { eager: true })
  @JoinColumn({ name: 'planId' })
  plan!: MembershipPlan;

  @Column({ type: 'timestamptz' })
  startAt!: Date;

  @Column({ type: 'timestamptz' })
  endAt!: Date;

  @Column({ type: 'varchar' })
  status!: MembershipInstanceStatus;

  @Column({ type: 'int', default: 0 })
  visitsUsed!: number;

  @OneToMany(() => MembershipPause, (p) => p.membership, { cascade: true })
  pauses!: MembershipPause[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
