import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Consumer, Kafka } from 'kafkajs';
import {
  EVENT_TOPICS,
  MywellnessUserSyncedPayload,
} from '@membership/shared';
import { MemberService } from '../member/member.service';

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(KafkaConsumerService.name);
  private consumer: Consumer | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly members: MemberService,
  ) {}

  async onModuleInit(): Promise<void> {
    const brokers = this.brokers();
    if (!brokers.length) {
      this.log.warn('KAFKA_BROKERS unset; Kafka consumer disabled');
      return;
    }
    const kafka = new Kafka({
      clientId:
        (this.config.get<string>('KAFKA_CLIENT_ID') ?? 'member-service') +
        '-consumer',
      brokers,
      retry: { retries: 5, initialRetryTime: 300 },
    });
    this.consumer = kafka.consumer({
      groupId:
        this.config.get<string>('KAFKA_GROUP_ID') ??
        'member-service-mywellness-sync',
    });
    await this.consumer.connect();
    await this.consumer.subscribe({
      topic: EVENT_TOPICS.MYWELLNESS_USER_SYNCED,
      fromBeginning: false,
    });
    void this.consumer.run({
      eachMessage: async ({ message }) => {
        if (!message.value) {
          return;
        }
        try {
          const payload = JSON.parse(
            message.value.toString(),
          ) as MywellnessUserSyncedPayload;
          const nameParts = (payload.displayName ?? '').trim().split(/\s+/);
          const firstName = nameParts[0] || 'Unknown';
          const lastName = nameParts.slice(1).join(' ') || '';
          await this.members.upsertByExternalId(
            payload.tenantId,
            payload.externalUserId,
            {
              firstName,
              lastName,
              email: payload.email ?? undefined,
            },
          );
        } catch (e) {
          this.log.warn(`Failed to process Kafka message: ${String(e)}`);
        }
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.consumer?.disconnect().catch(() => undefined);
    this.consumer = null;
  }

  private brokers(): string[] {
    const raw =
      this.config.get<string>('KAFKA_BROKERS') ??
      process.env.KAFKA_BROKERS ??
      '';
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}
