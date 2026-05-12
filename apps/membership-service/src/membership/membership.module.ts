import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MemberMembership } from '../entities/member-membership.entity';
import { MembershipPause } from '../entities/membership-pause.entity';
import { PlanModule } from '../plan/plan.module';
import { MembershipController } from './membership.controller';
import { MembershipService } from './membership.service';
import { ExpiryTask } from './expiry.task';

@Module({
  imports: [
    TypeOrmModule.forFeature([MemberMembership, MembershipPause]),
    PlanModule,
  ],
  controllers: [MembershipController],
  providers: [MembershipService, ExpiryTask],
  exports: [MembershipService],
})
export class MembershipModule {}
