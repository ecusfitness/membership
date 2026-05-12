import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MemberMembership } from '../entities/member-membership.entity';
import { MemberClientService } from '../member/member-client.service';
import { AccessValidationService } from './access-validation.service';
import { AccessController } from './access.controller';
import { MembershipModule } from '../membership/membership.module';

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([MemberMembership]),
    MembershipModule,
  ],
  controllers: [AccessController],
  providers: [MemberClientService, AccessValidationService],
})
export class AccessModule {}
