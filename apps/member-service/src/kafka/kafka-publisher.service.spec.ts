import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { KafkaPublisherService } from './kafka-publisher.service';

describe('KafkaPublisherService', () => {
  let service: KafkaPublisherService;

  function buildModule(kafkaBrokers: string | undefined) {
    return Test.createTestingModule({
      providers: [
        KafkaPublisherService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'KAFKA_BROKERS') return kafkaBrokers;
              return undefined;
            }),
          },
        },
      ],
    }).compile();
  }

  describe('when KAFKA_BROKERS is not set', () => {
    beforeEach(async () => {
      const module: TestingModule = await buildModule(undefined);
      service = module.get(KafkaPublisherService);
      // intentionally do NOT call onModuleInit — producer stays null
    });

    it('publish() resolves silently without throwing', async () => {
      await expect(
        service.publish('some-topic', { key: 'value' }),
      ).resolves.toBeUndefined();
    });
  });

  describe('when KAFKA_BROKERS is set but onModuleInit is not called', () => {
    beforeEach(async () => {
      const module: TestingModule = await buildModule('localhost:9092');
      service = module.get(KafkaPublisherService);
      // producer not connected — simulates cold service
    });

    it('publish() is a no-op when producer is null', async () => {
      await expect(
        service.publish('topic', { foo: 'bar' }),
      ).resolves.toBeUndefined();
    });
  });
});
