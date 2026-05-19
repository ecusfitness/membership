'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Member, CreateMemberInput } from '@/lib/api/client';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { message?: string }).message ?? 'Error');
  return data as T;
}

export function useMembers() {
  return useQuery<Member[]>({
    queryKey: ['members'],
    queryFn: () => fetchJson('/api/members'),
  });
}

export function useMember(id: string) {
  return useQuery<Member>({
    queryKey: ['members', id],
    queryFn: () => fetchJson(`/api/members/${id}`),
    enabled: !!id,
  });
}

export function useCreateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMemberInput) =>
      fetchJson<Member>('/api/members', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members'] }),
  });
}

export function useUpdateMember(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<CreateMemberInput>) =>
      fetchJson<Member>(`/api/members/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] });
      qc.invalidateQueries({ queryKey: ['members', id] });
    },
  });
}

export function useDeleteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      fetchJson(`/api/members/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['members'] }),
  });
}

export function useMemberMemberships(memberId: string) {
  return useQuery({
    queryKey: ['members', memberId, 'memberships'],
    queryFn: () => fetchJson(`/api/members/${memberId}/memberships`),
    enabled: !!memberId,
  });
}
