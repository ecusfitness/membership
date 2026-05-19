/**
 * Kafka integration test — publish → consume round-trip.
 *
 * Requires Docker to be running. Spins up a real single-node Kafka broker
 * via testcontainers, then verifies that:
 *   1. KafkaPublisherService can send a message to a topic.
 *   2. A raw kafkajs consumer receives the exact message.
 *
 * Run with:  pnpm --filter @membership/integration-mywellness test:integration
 *
 * Skipped automatically in CI if Docker is not available.
 */

import { KafkaContainer, StartedKafkaContainer } from '@testcontainers/kafka';
import { Kafka, Consumer, Producer, logLevel } from 'kafkajs';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { KafkaPublisherService } from '../kafka/kafka-publisher.service';
import { EVENT_TOPICS } from '@membership/shared';

jest.setTimeout(120_000);

let kafkaContainer: StartedKafkaContainer;
let brokers: string[];

beforeAll(async () => {
  try {
    kafkaContainer = await new KafkaContainer('confluentinc/cp-kafka:7.4.3').start();
    brokers = [`${kafkaContainer.getHost()}:${kafkaContainer.getMappedPort(9093)}`];
  } catch (e) {
    console.warn('Docker not available, skipping Kafka integration tests:', String(e));
  }
});

afterAll(async () => {
  await kafkaContainer?.stop().catch(() => undefined);
});

describe('Kafka publish → consume round-trip', () => {
  let module: TestingModule;
  let publisher: KafkaPublisherService;
  let consumer: Consumer;
  let producer: Producer; // raw kafkajs consumer to verify messages

  beforeEach(async () => {
    if (!kafkaContainer) {
      return;
    }

    module = await Test.createTestingModule({
      providers: [
        KafkaPublisherService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'KAFKA_BROKERS') return brokers.join(',');
              if (key === 'KAFKA_CLIENT_ID') return 'integration-test-publisher';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    publisher = module.get(KafkaPublisherService);
    await publisher.onModuleInit();

    const kafka = new Kafka({ brokers, logLevel: logLevel.NOTHING });
    consumer = kafka.consumer({ groupId: `test-consumer-${Date.now()}` });
    await consumer.connect();
  });

  afterEach(async () => {
    await publisher?.onModuleDestroy().catch(() => undefined);
    await consumer?.disconnect().catch(() => undefined);
  });

  it('MYWELLNESS_USER_SYNCED message is received by consumer', async () => {
    if (!kafkaContainer) {
      console.warn('Skipping: Docker not available');
      return;
    }

    const topic = EVENT_TOPICS.MYWELLNESS_USER_SYNCED;
    const payload = {
      tenantId: 'tenant-test',
      externalUserId: 'ext-kafka-1',
      email: 'user@example.com',
      displayName: 'Kafka User',
    };

    await consumer.subscribe({ topic, fromBeginning: false });

    // Wait for the consumer to receive the message
    const received = await new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout waiting for Kafka message')), 30_000);

      void consumer.run({
        eachMessage: async ({ message }) => {
          if (message.value) {
            clearTimeout(timeout);
            resolve(message.value.toString());
          }
        },
      });

      // Publish after subscribing so we don't miss it
      setTimeout(() => {
        publisher.publish(topic, payload).catch(reject);
      }, 500);
    });

    expect(JSON.parse(received)).toMatchObject(payload);
  });

  it('messages from multiple publishes arrive in order', async () => {
    if (!kafkaContainer) {
      return;
    }

    const topic = EVENT_TOPICS.MEMBER_UPSERTED;
    const messages = [
      { tenantId: 'tenant-1', memberId: 'a', externalMywellnessId: null, email: null },
      { tenantId: 'tenant-1', memberId: 'b', externalMywellnessId: null, email: null },
      { tenantId: 'tenant-1', memberId: 'c', externalMywellnessId: null, email: null },
    ];

    await consumer.subscribe({ topic, fromBeginning: false });

    const received: string[] = [];
    const done = new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timeout')), 30_000);
      void consumer.run({
        eachMessage: async ({ message }) => {
          if (message.value) {
            received.push(message.value.toString());
            if (received.length === messages.length) {
              clearTimeout(timeout);
              resolve();
            }
          }
        },
      });
    });

    await new Promise((r) => setTimeout(r, 500));
    for (const msg of messages) {
      await publisher.publish(topic, msg);
    }
    await done;

    const parsed = received.map((r) => JSON.parse(r));
    expect(parsed.map((p: any) => p.memberId)).toEqual(['a', 'b', 'c']);
  });
});
