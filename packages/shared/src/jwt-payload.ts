export interface AccessTokenPayload {
  sub: string;
  tenantId: string;
  typ: 'tenant_api' | 'service';
}
