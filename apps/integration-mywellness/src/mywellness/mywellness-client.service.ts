import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { MywellnessUser } from './mywellness.types';

/**
 * Adapter to Technogym MyWellness / Open Platform HTTP API.
 * Configure MYWELLNESS_API_BASE_URL; endpoint paths are placeholders until contract is finalized.
 */
@Injectable()
export class MywellnessClientService {
  private readonly log = new Logger(MywellnessClientService.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  private baseUrl(): string {
    return (
      this.config.get<string>('MYWELLNESS_API_BASE_URL') ??
      'https://api.example-technogym.local'
    );
  }

  /**
   * Fetches a page of users. Real API will use OAuth and pagination from Technogym docs.
   */
  async listUsers(
    accessToken: string,
    cursor?: string | null,
  ): Promise<{ users: MywellnessUser[]; nextCursor: string | null }> {
    const url = `${this.baseUrl()}/v1/users`;
    try {
      const { data } = await firstValueFrom(
        this.http.get<unknown>(url, {
          headers: { Authorization: `Bearer ${accessToken}` },
          params: cursor ? { cursor } : {},
          validateStatus: () => true,
        }),
      );
      return this.mapListResponse(data);
    } catch (e) {
      this.log.warn(`MyWellness listUsers failed (${url}): ${String(e)}`);
      return this.mockUsers(cursor);
    }
  }

  private mapListResponse(data: unknown): {
    users: MywellnessUser[];
    nextCursor: string | null;
  } {
    if (
      data &&
      typeof data === 'object' &&
      'users' in data &&
      Array.isArray((data as Record<string, unknown>).users)
    ) {
      const payload = data as Record<string, unknown>;
      const raw = payload['users'] as unknown[];
      const users = raw.map((u) => this.mapUser(u)).filter(Boolean) as MywellnessUser[];
      const next =
        typeof payload['nextCursor'] === 'string' ? payload['nextCursor'] : null;
      return { users, nextCursor: next };
    }
    return { users: [], nextCursor: null };
  }

  private mapUser(u: unknown): MywellnessUser | null {
    if (!u || typeof u !== 'object') {
      return null;
    }
    const o = u as Record<string, unknown>;
    const id = o.id ?? o.userId;
    if (typeof id !== 'string') {
      return null;
    }
    return {
      id,
      email: typeof o.email === 'string' ? o.email : null,
      firstName: typeof o.firstName === 'string' ? o.firstName : null,
      lastName: typeof o.lastName === 'string' ? o.lastName : null,
    };
  }

  /** Deterministic mock when API is unreachable (local dev). */
  private mockUsers(cursor?: string | null): {
    users: MywellnessUser[];
    nextCursor: string | null;
  } {
    if (cursor) {
      return { users: [], nextCursor: null };
    }
    return {
      users: [
        {
          id: 'mock-wellness-1',
          email: 'mock1@example.com',
          firstName: 'Mock',
          lastName: 'Member',
        },
      ],
      nextCursor: null,
    };
  }
}
