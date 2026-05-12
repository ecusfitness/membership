import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EVENT_TOPICS, MywellnessUserSyncedPayload } from '@membership/shared';
import { MywellnessClientService } from '../mywellness/mywellness-client.service';
import { SyncCursor } from '../entities/sync-cursor.entity';
import { KafkaPublisherService } from '../kafka/kafka-publisher.service';

@Injectable()
export class SyncService {
  private readonly log = new Logger(SyncService.name);

  constructor(
    private readonly client: MywellnessClientService,
    @InjectRepository(SyncCursor)
    private readonly cursors: Repository<SyncCursor>,
    private readonly kafka: KafkaPublisherService,
  ) {}

  /**
   * Idempotent sync: publishes one Kafka message per user; member-service consumes and upserts.
   */
  async syncUsers(
    tenantId: string,
    mywellnessAccessToken: string,
  ): Promise<{ published: number }> {
    let cursorRow = await this.cursors.findOne({
      where: { tenantId, resource: 'users' },
    });
    if (!cursorRow) {
      cursorRow = this.cursors.create({
        tenantId,
        resource: 'users',
        cursor: null,
      });
      await this.cursors.save(cursorRow);
    }
    let cursor = cursorRow.cursor;
    let published = 0;
    let next: string | null = null;
    do {
      const page = await this.client.listUsers(mywellnessAccessToken, cursor);
      for (const u of page.users) {
        const payload: MywellnessUserSyncedPayload = {
          tenantId,
          externalUserId: u.id,
          email: u.email,
          displayName:
            [u.firstName, u.lastName].filter(Boolean).join(' ') || null,
        };
        await this.kafka.publish(EVENT_TOPICS.MYWELLNESS_USER_SYNCED, payload);
        published += 1;
      }
      next = page.nextCursor;
      cursor = next;
    } while (next);

    cursorRow.cursor = null;
    await this.cursors.save(cursorRow);
    this.log.log(`Sync completed for tenant ${tenantId}, published ${published}`);
    return { published };
  }
}
