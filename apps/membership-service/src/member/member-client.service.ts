import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

export interface MemberSummary {
  id: string;
  tenantId: string;
  dateOfBirth: string | null;
  status: string;
}

@Injectable()
export class MemberClientService {
  private readonly baseUrl: string;

  constructor(
    private readonly http: HttpService,
    config: ConfigService,
  ) {
    this.baseUrl =
      config.get<string>('MEMBER_SERVICE_URL') ?? 'http://127.0.0.1:3001';
  }

  async getSummary(
    memberId: string,
    authorization: string,
  ): Promise<MemberSummary> {
    const { data } = await firstValueFrom(
      this.http.get<MemberSummary>(
        `${this.baseUrl}/internal/members/${memberId}/summary`,
        { headers: { Authorization: authorization } },
      ),
    );
    return data;
  }
}
