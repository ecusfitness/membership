import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { KafkaPublisherService } from './kafka-publisher.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [KafkaPublisherService],
  exports: [KafkaPublisherService],
})
export class KafkaModule {}
