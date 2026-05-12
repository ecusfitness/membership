import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SyncCursor } from '../entities/sync-cursor.entity';
import { MywellnessClientService } from '../mywellness/mywellness-client.service';
import { SyncService } from './sync.service';
import { SyncController } from './sync.controller';

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([SyncCursor])],
  controllers: [SyncController],
  providers: [MywellnessClientService, SyncService],
})
export class SyncModule {}
