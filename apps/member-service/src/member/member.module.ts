import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Member } from '../entities/member.entity';
import { Group } from '../entities/group.entity';
import { MemberController } from './member.controller';
import { MemberService } from './member.service';
import { InternalMemberController } from './internal-member.controller';
import { KafkaConsumerService } from '../kafka/kafka-consumer.service';

@Module({
  imports: [TypeOrmModule.forFeature([Member, Group])],
  controllers: [MemberController, InternalMemberController],
  providers: [MemberService, KafkaConsumerService],
  exports: [MemberService],
})
export class MemberModule {}
