import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class KafkaPublisherService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(KafkaPublisherService.name);
  private producer: Producer | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const brokers = this.brokers();
    if (!brokers.length) {
      this.log.warn('KAFKA_BROKERS unset; Kafka producer disabled');
      return;
    }
    const kafka = new Kafka({
      clientId:
        this.config.get<string>('KAFKA_CLIENT_ID') ?? 'integration-mywellness',
      brokers,
      retry: { retries: 5, initialRetryTime: 300 },
    });
    this.producer = kafka.producer();
    await this.producer.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.producer?.disconnect().catch(() => undefined);
    this.producer = null;
  }

  async publish(topic: string, payload: unknown): Promise<void> {
    if (!this.producer) {
      return;
    }
    await this.producer.send({
      topic,
      messages: [{ value: JSON.stringify(payload) }],
    });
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
