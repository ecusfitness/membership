import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MemberMembership } from './member-membership.entity';

@Entity('membership_pauses')
export class MembershipPause {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  membershipId!: string;

  @ManyToOne(() => MemberMembership, (m) => m.pauses, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'membershipId' })
  membership!: MemberMembership;

  @Column({ type: 'timestamptz' })
  startsAt!: Date;

  @Column({ type: 'timestamptz' })
  endsAt!: Date;

  @Column({ type: 'varchar', nullable: true })
  reason!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
