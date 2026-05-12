import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AccessTokenPayload } from '@membership/shared';

@Injectable()
export class TenantThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(
    req: Record<string, unknown>,
  ): Promise<string> {
    const user = req['user'] as AccessTokenPayload | undefined;
    const tenant = user?.tenantId ?? 'anon';
    const ip = (req['ip'] as string) ?? 'unknown';
    return `${tenant}:${ip}`;
  }

  protected override getRequestResponse(context: ExecutionContext) {
    const http = context.switchToHttp();
    return { req: http.getRequest(), res: http.getResponse() };
  }
}
