import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SyncService } from './sync.service';
import { SyncCursor } from '../entities/sync-cursor.entity';
import { MywellnessClientService } from '../mywellness/mywellness-client.service';
import { KafkaPublisherService } from '../kafka/kafka-publisher.service';
import { EVENT_TOPICS } from '@membership/shared';

const TENANT = 'tenant-1';

const makeMockRepo = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
});

function makeUser(id: string) {
  return { id, email: `${id}@example.com`, firstName: 'Mock', lastName: 'User' };
}

describe('SyncService', () => {
  let service: SyncService;
  let client: { listUsers: jest.Mock };
  let kafka: { publish: jest.Mock };
  let cursorRepo: ReturnType<typeof makeMockRepo>;

  beforeEach(async () => {
    cursorRepo = makeMockRepo();
    client = { listUsers: jest.fn() };
    kafka = { publish: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SyncService,
        { provide: MywellnessClientService, useValue: client },
        { provide: getRepositoryToken(SyncCursor), useValue: cursorRepo },
        { provide: KafkaPublisherService, useValue: kafka },
      ],
    }).compile();

    service = module.get(SyncService);
  });

  describe('syncUsers', () => {
    it('publishes one MYWELLNESS_USER_SYNCED event per user', async () => {
      const cursorRow = { tenantId: TENANT, resource: 'users', cursor: null };
      cursorRepo.findOne.mockResolvedValue(null);
      cursorRepo.create.mockReturnValue(cursorRow);
      cursorRepo.save.mockResolvedValue(cursorRow);

      client.listUsers.mockResolvedValue({
        users: [makeUser('ext-1'), makeUser('ext-2')],
        nextCursor: null,
      });

      const result = await service.syncUsers(TENANT, 'access-token');

      expect(result).toEqual({ published: 2 });
      expect(kafka.publish).toHaveBeenCalledTimes(2);
      expect(kafka.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MYWELLNESS_USER_SYNCED,
        expect.objectContaining({ tenantId: TENANT, externalUserId: 'ext-1' }),
      );
    });

    it('passes an existing cursor to the first listUsers call', async () => {
      const cursorRow = { tenantId: TENANT, resource: 'users', cursor: 'old-cursor' };
      cursorRepo.findOne.mockResolvedValue(cursorRow);
      cursorRepo.save.mockResolvedValue(cursorRow);

      client.listUsers.mockResolvedValue({ users: [], nextCursor: null });

      await service.syncUsers(TENANT, 'token');

      expect(client.listUsers).toHaveBeenCalledWith('token', 'old-cursor');
    });

    it('follows pagination until nextCursor is null', async () => {
      const cursorRow = { tenantId: TENANT, resource: 'users', cursor: null };
      cursorRepo.findOne.mockResolvedValue(cursorRow);
      cursorRepo.save.mockResolvedValue(cursorRow);

      client.listUsers
        .mockResolvedValueOnce({ users: [makeUser('u1')], nextCursor: 'page-2' })
        .mockResolvedValueOnce({ users: [makeUser('u2')], nextCursor: null });

      const result = await service.syncUsers(TENANT, 'token');

      expect(client.listUsers).toHaveBeenCalledTimes(2);
      expect(client.listUsers).toHaveBeenNthCalledWith(2, 'token', 'page-2');
      expect(result).toEqual({ published: 2 });
    });

    it('resets cursor to null after completing a full sync', async () => {
      const cursorRow = { tenantId: TENANT, resource: 'users', cursor: 'stale' };
      cursorRepo.findOne.mockResolvedValue(cursorRow);
      cursorRepo.save.mockResolvedValue(cursorRow);

      client.listUsers.mockResolvedValue({ users: [], nextCursor: null });

      await service.syncUsers(TENANT, 'token');

      expect(cursorRow.cursor).toBeNull();
      expect(cursorRepo.save).toHaveBeenLastCalledWith(cursorRow);
    });

    it('creates a new cursor row when none exists for the tenant', async () => {
      const newRow = { tenantId: TENANT, resource: 'users', cursor: null };
      cursorRepo.findOne.mockResolvedValue(null);
      cursorRepo.create.mockReturnValue(newRow);
      cursorRepo.save.mockResolvedValue(newRow);

      client.listUsers.mockResolvedValue({ users: [], nextCursor: null });

      await service.syncUsers(TENANT, 'token');

      // First save: creating the cursor row
      expect(cursorRepo.save).toHaveBeenCalledWith(newRow);
    });

    it('includes displayName as firstName + lastName joined', async () => {
      const cursorRow = { tenantId: TENANT, resource: 'users', cursor: null };
      cursorRepo.findOne.mockResolvedValue(null);
      cursorRepo.create.mockReturnValue(cursorRow);
      cursorRepo.save.mockResolvedValue(cursorRow);

      client.listUsers.mockResolvedValue({
        users: [{ id: 'u1', email: 'u@x.com', firstName: 'Alice', lastName: 'Smith' }],
        nextCursor: null,
      });

      await service.syncUsers(TENANT, 'token');

      expect(kafka.publish).toHaveBeenCalledWith(
        EVENT_TOPICS.MYWELLNESS_USER_SYNCED,
        expect.objectContaining({ displayName: 'Alice Smith' }),
      );
    });

    it('returns { published: 0 } when the page is empty', async () => {
      const cursorRow = { tenantId: TENANT, resource: 'users', cursor: null };
      cursorRepo.findOne.mockResolvedValue(cursorRow);
      cursorRepo.save.mockResolvedValue(cursorRow);

      client.listUsers.mockResolvedValue({ users: [], nextCursor: null });

      const result = await service.syncUsers(TENANT, 'token');

      expect(result).toEqual({ published: 0 });
      expect(kafka.publish).not.toHaveBeenCalled();
    });
  });
});
