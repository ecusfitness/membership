'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Plan, CreatePlanInput } from '@/lib/api/client';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { message?: string }).message ?? 'Error');
  return data as T;
}

export function usePlans() {
  return useQuery<Plan[]>({
    queryKey: ['plans'],
    queryFn: () => fetchJson('/api/plans'),
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePlanInput & { accessWindows?: { dayOfWeek: number; startTime: string; endTime: string }[] }) =>
      fetchJson<Plan>('/api/plans', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans'] }),
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson(`/api/plans/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans'] }),
  });
}
