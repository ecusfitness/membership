/** Kafka topic names (same strings work as keys in other brokers if migrated). */
export const EVENT_TOPICS = {
  MEMBER_UPSERTED: 'membership.member.upserted',
  MEMBER_GROUP_CHANGED: 'membership.member.group-changed',
  MEMBERSHIP_ACTIVATED: 'membership.membership.activated',
  MEMBERSHIP_PAUSED: 'membership.membership.paused',
  VISIT_CONSUMED: 'membership.visit.consumed',
  MEMBERSHIP_EXPIRED: 'membership.membership.expired',
  MYWELLNESS_USER_SYNCED: 'integration.mywellness.user-synced',
} as const;

/** @deprecated Use EVENT_TOPICS */
export const EVENT_SUBJECTS = EVENT_TOPICS;

export interface MemberUpsertedPayload {
  tenantId: string;
  memberId: string;
  externalMywellnessId?: string | null;
  email?: string | null;
}

export interface MemberGroupChangedPayload {
  tenantId: string;
  memberId: string;
  groupIds: string[];
}

export interface MembershipActivatedPayload {
  tenantId: string;
  memberId: string;
  membershipId: string;
  planId: string;
}

export interface MembershipPausedPayload {
  tenantId: string;
  membershipId: string;
  reason?: string;
}

export interface VisitConsumedPayload {
  tenantId: string;
  memberId: string;
  membershipId: string;
  visitsRemaining?: number | null;
}

export interface MembershipExpiredPayload {
  tenantId: string;
  membershipId: string;
  reason: 'time' | 'visits' | 'manual';
}

export interface MywellnessUserSyncedPayload {
  tenantId: string;
  externalUserId: string;
  email?: string | null;
  displayName?: string | null;
}
