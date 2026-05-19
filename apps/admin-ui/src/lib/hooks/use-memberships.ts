'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Membership, AssignMembershipInput, PauseMembershipInput } from '@/lib/api/client';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { message?: string }).message ?? 'Error');
  return data as T;
}

export function useAssignMembership() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: AssignMembershipInput) =>
      fetchJson<Membership>('/api/memberships', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['members', vars.memberId, 'memberships'] });
    },
  });
}

export function usePauseMembership(memberId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PauseMembershipInput }) =>
      fetchJson<Membership>(`/api/memberships/${id}/pause`, { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      if (memberId) qc.invalidateQueries({ queryKey: ['members', memberId, 'memberships'] });
    },
  });
}

export function useResumeMembership(memberId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson<Membership>(`/api/memberships/${id}/resume`, { method: 'POST' }),
    onSuccess: () => {
      if (memberId) qc.invalidateQueries({ queryKey: ['members', memberId, 'memberships'] });
    },
  });
}

export function useCancelMembership(memberId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/memberships/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      if (memberId) qc.invalidateQueries({ queryKey: ['members', memberId, 'memberships'] });
    },
  });
}
