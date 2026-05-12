import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { MywellnessClientService } from './mywellness-client.service';

const mockHttpService = () => ({ get: jest.fn() });
const mockConfigService = () => ({ get: jest.fn().mockReturnValue(undefined) });

describe('MywellnessClientService', () => {
  let service: MywellnessClientService;
  let http: ReturnType<typeof mockHttpService>;

  beforeEach(async () => {
    http = mockHttpService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MywellnessClientService,
        { provide: HttpService, useValue: http },
        { provide: ConfigService, useValue: mockConfigService() },
      ],
    }).compile();

    service = module.get(MywellnessClientService);
  });

  describe('listUsers — successful API response', () => {
    it('returns mapped users from the API', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            users: [{ id: 'u1', email: 'alice@example.com', firstName: 'Alice', lastName: 'Smith' }],
            nextCursor: null,
          },
        } as any),
      );

      const result = await service.listUsers('token-abc');

      expect(result.users).toHaveLength(1);
      expect(result.users[0]).toMatchObject({
        id: 'u1',
        email: 'alice@example.com',
        firstName: 'Alice',
        lastName: 'Smith',
      });
      expect(result.nextCursor).toBeNull();
    });

    it('forwards the nextCursor when the API provides pagination', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            users: [{ id: 'u2', email: null, firstName: null, lastName: null }],
            nextCursor: 'cursor-page-2',
          },
        } as any),
      );

      const result = await service.listUsers('token');

      expect(result.nextCursor).toBe('cursor-page-2');
    });

    it('passes the cursor as a query param when provided', async () => {
      http.get.mockReturnValue(of({ data: { users: [], nextCursor: null } } as any));

      await service.listUsers('token', 'cursor-abc');

      expect(http.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { cursor: 'cursor-abc' } }),
      );
    });

    it('sends no cursor param when cursor is null', async () => {
      http.get.mockReturnValue(of({ data: { users: [], nextCursor: null } } as any));

      await service.listUsers('token', null);

      expect(http.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: {} }),
      );
    });

    it('filters out users that have no id field', async () => {
      http.get.mockReturnValue(
        of({
          data: {
            users: [
              { id: 'valid', email: null, firstName: null, lastName: null },
              { noId: true }, // invalid
            ],
            nextCursor: null,
          },
        } as any),
      );

      const result = await service.listUsers('token');

      expect(result.users).toHaveLength(1);
      expect(result.users[0].id).toBe('valid');
    });
  });

  describe('listUsers — API failure fallback (mock data)', () => {
    it('returns one mock user when the API call throws', async () => {
      http.get.mockImplementation(() => throwError(() => new Error('Network error')));

      const result = await service.listUsers('bad-token');

      expect(result.users).toHaveLength(1);
      expect(result.users[0].id).toBe('mock-wellness-1');
      expect(result.nextCursor).toBeNull();
    });

    it('returns empty array for a subsequent page in mock mode', async () => {
      http.get.mockImplementation(() => throwError(() => new Error('Network error')));

      const result = await service.listUsers('bad-token', 'any-cursor');

      expect(result.users).toHaveLength(0);
      expect(result.nextCursor).toBeNull();
    });
  });

  describe('listUsers — malformed API responses', () => {
    it('returns empty when response has no users array', async () => {
      http.get.mockReturnValue(of({ data: { something: 'else' } } as any));

      const result = await service.listUsers('token');

      expect(result.users).toHaveLength(0);
    });

    it('returns empty when response data is null', async () => {
      http.get.mockReturnValue(of({ data: null } as any));

      const result = await service.listUsers('token');

      expect(result.users).toHaveLength(0);
    });
  });
});
