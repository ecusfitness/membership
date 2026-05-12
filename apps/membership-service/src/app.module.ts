import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { SharedAuthModule, JwtAuthGuard } from '@membership/shared';
import { MembershipPlan } from './entities/membership-plan.entity';
import { PlanAccessWindow } from './entities/plan-access-window.entity';
import { MemberMembership } from './entities/member-membership.entity';
import { MembershipPause } from './entities/membership-pause.entity';
import { PlanModule } from './plan/plan.module';
import { MembershipModule } from './membership/membership.module';
import { AccessModule } from './access/access.module';
import { HealthModule } from './health/health.module';
import { KafkaModule } from './kafka/kafka.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get<string>('DATABASE_URL'),
        entities: [
          MembershipPlan,
          PlanAccessWindow,
          MemberMembership,
          MembershipPause,
        ],
        synchronize: config.get('NODE_ENV') !== 'production',
        logging: config.get('NODE_ENV') === 'development',
      }),
    }),
    SharedAuthModule.register(
      process.env.JWT_SECRET ?? 'dev-change-me-use-long-secret',
    ),
    KafkaModule,
    PlanModule,
    MembershipModule,
    AccessModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
