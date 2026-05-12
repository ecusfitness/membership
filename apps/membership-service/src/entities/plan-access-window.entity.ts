import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MembershipPlan } from './membership-plan.entity';

/** 0 = Sunday ... 6 = Saturday (JS getDay) */
@Entity('plan_access_windows')
export class PlanAccessWindow {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  planId!: string;

  @ManyToOne(() => MembershipPlan, (p) => p.accessWindows, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'planId' })
  plan!: MembershipPlan;

  @Column({ type: 'smallint' })
  dayOfWeek!: number;

  /** HH:mm in tenant timezone */
  @Column({ type: 'varchar', length: 5 })
  startTime!: string;

  @Column({ type: 'varchar', length: 5 })
  endTime!: string;
}
