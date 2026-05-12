import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AccessTokenPayload } from './jwt-payload';

export const TenantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<{ user?: AccessTokenPayload }>();
    return req.user?.tenantId ?? '';
  },
);
