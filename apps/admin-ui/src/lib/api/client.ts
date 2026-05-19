const SERVICE_URLS = {
  platform: process.env.PLATFORM_SERVICE_URL ?? 'http://localhost:3000',
  member: process.env.MEMBER_SERVICE_URL ?? 'http://localhost:3001',
  membership: process.env.MEMBERSHIP_SERVICE_URL ?? 'http://localhost:3002',
  integration: process.env.INTEGRATION_SERVICE_URL ?? 'http://localhost:3003',
} as const;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  service: keyof typeof SERVICE_URLS,
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...init } = options;
  const url = `${SERVICE_URLS[service]}${path}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(res.status, body.message ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export const api = {
  platform: {
    token: (apiKey: string) =>
      request<{ accessToken: string }>('platform', '/auth/token', {
        method: 'POST',
        body: JSON.stringify({ apiKey }),
      }),
    createTenant: (name: string, token: string) =>
      request<{ id: string; name: string }>('platform', '/tenants', {
        method: 'POST',
        body: JSON.stringify({ name }),
        token,
      }),
  },
  members: {
    list: (token: string) =>
      request<Member[]>('member', '/members', { token }),
    get: (id: string, token: string) =>
      request<Member>('member', `/members/${id}`, { token }),
    create: (data: CreateMemberInput, token: string) =>
      request<Member>('member', '/members', {
        method: 'POST',
        body: JSON.stringify(data),
        token,
      }),
    update: (id: string, data: Partial<CreateMemberInput>, token: string) =>
      request<Member>('member', `/members/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
        token,
      }),
    remove: (id: string, token: string) =>
      request<void>('member', `/members/${id}`, { method: 'DELETE', token }),
  },
  plans: {
    list: (token: string) =>
      request<Plan[]>('membership', '/plans', { token }),
    create: (data: CreatePlanInput, token: string) =>
      request<Plan>('membership', '/plans', {
        method: 'POST',
        body: JSON.stringify(data),
        token,
      }),
  },
  memberships: {
    listForMember: (memberId: string, token: string) =>
      request<Membership[]>('membership', `/member-memberships/member/${memberId}`, { token }),
    assign: (data: AssignMembershipInput, token: string) =>
      request<Membership>('membership', '/member-memberships/assign', {
        method: 'POST',
        body: JSON.stringify(data),
        token,
      }),
    cancel: (id: string, token: string) =>
      request<void>('membership', `/member-memberships/${id}/cancel`, {
        method: 'POST',
        token,
      }),
    pause: (id: string, data: PauseMembershipInput, token: string) =>
      request<Membership>('membership', `/member-memberships/${id}/pause`, {
        method: 'POST',
        body: JSON.stringify(data),
        token,
      }),
    resume: (id: string, token: string) =>
      request<Membership>('membership', `/member-memberships/${id}/resume`, {
        method: 'POST',
        token,
      }),
  },
};

// ─── Domain types ────────────────────────────────────────────────────────────

export interface Member {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  externalMywellnessId: string | null;
  dateOfBirth: string | null;
  status: 'active' | 'inactive';
  groups: Group[];
  createdAt: string;
  updatedAt: string;
}

export interface Group {
  id: string;
  name: string;
}

export interface Plan {
  id: string;
  tenantId: string;
  name: string;
  durationType: 'monthly' | 'annual' | 'custom';
  durationDays: number | null;
  maxVisits: number | null;
  minAge: number | null;
  maxAge: number | null;
  accessWindows: AccessWindow[];
}

export interface AccessWindow {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Membership {
  id: string;
  tenantId: string;
  memberId: string;
  planId: string;
  plan: Plan;
  startAt: string;
  endAt: string;
  status: 'active' | 'expired' | 'cancelled';
  visitsUsed: number;
  pauses: MembershipPause[];
}

export interface MembershipPause {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface CreateMemberInput {
  firstName: string;
  lastName: string;
  email?: string;
  dateOfBirth?: string;
  groupIds?: string[];
}

export interface CreatePlanInput {
  name: string;
  durationType: 'monthly' | 'annual' | 'custom';
  durationDays?: number;
  maxVisits?: number;
  minAge?: number;
  maxAge?: number;
}

export interface AssignMembershipInput {
  memberId: string;
  planId: string;
  startAt?: string;
}

export interface PauseMembershipInput {
  startsAt: string;
  endsAt: string;
  reason?: string;
}
