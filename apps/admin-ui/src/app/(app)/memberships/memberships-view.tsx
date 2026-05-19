'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  CreditCard, UserPlus, Play, Pause, X, Calendar,
  ChevronRight, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageSpinner } from '@/components/ui/spinner';
import { PageTemplate } from '@/components/template/page-template';
import { useMembers } from '@/lib/hooks/use-members';
import { usePlans } from '@/lib/hooks/use-plans';
import {
  useAssignMembership,
  usePauseMembership,
  useResumeMembership,
  useCancelMembership,
} from '@/lib/hooks/use-memberships';
import { useMemberMemberships } from '@/lib/hooks/use-members';
import { formatDate, getInitials } from '@/lib/utils';
import type { Member, Membership } from '@/lib/api/client';

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Membership['status'] }) {
  const map = {
    active:    { label: 'Activa',    variant: 'active'    as const },
    expired:   { label: 'Expirada',  variant: 'expired'   as const },
    cancelled: { label: 'Cancelada', variant: 'cancelled' as const },
  };
  const cfg = map[status] ?? { label: status, variant: 'outline' as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

// ─── Assign panel ─────────────────────────────────────────────────────────────

function AssignPanel({ onClose }: { onClose: () => void }) {
  const { data: members } = useMembers();
  const { data: plans }   = usePlans();
  const assign = useAssignMembership();

  const [memberId, setMemberId] = useState('');
  const [planId,   setPlanId]   = useState('');
  const [startAt,  setStartAt]  = useState('');
  const [error,    setError]    = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!memberId || !planId) { setError('Selecciona miembro y plan.'); return; }
    try {
      await assign.mutateAsync({ memberId, planId, startAt: startAt || undefined });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al asignar');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="w-full max-w-md bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Asignar Membresía</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>✕</Button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col p-6 gap-5 overflow-y-auto">

          {/* Member picker */}
          <div className="space-y-1.5">
            <Label>Miembro <span className="text-red-500">*</span></Label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">— Selecciona un miembro —</option>
              {members?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.firstName} {m.lastName}{m.email ? ` (${m.email})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Plan picker */}
          <div className="space-y-1.5">
            <Label>Plan <span className="text-red-500">*</span></Label>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {plans?.map((p) => (
                <label key={p.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3 transition-colors ${
                  planId === p.id
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}>
                  <input type="radio" className="sr-only" value={p.id}
                    checked={planId === p.id} onChange={() => setPlanId(p.id)} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {p.durationType === 'monthly' ? '30 días' : p.durationType === 'annual' ? '365 días' : `${p.durationDays ?? '?'} días`}
                      {p.maxVisits ? ` · ${p.maxVisits} visitas` : ' · Visitas ilimitadas'}
                    </p>
                  </div>
                  {planId === p.id && (
                    <div className="h-5 w-5 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                </label>
              ))}
              {(!plans || plans.length === 0) && (
                <p className="text-sm text-slate-400 py-4 text-center">
                  No hay planes. <Link href="/plans" className="text-brand-600 underline">Crea uno primero.</Link>
                </p>
              )}
            </div>
          </div>

          {/* Start date (optional) */}
          <div className="space-y-1.5">
            <Label htmlFor="startAt">Fecha de inicio <span className="text-slate-400 font-normal">(opcional)</span></Label>
            <Input id="startAt" type="date" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            <p className="text-xs text-slate-400">Por defecto: hoy</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-600">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="mt-auto pt-4 border-t border-slate-100 flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            <Button type="submit" className="flex-1" disabled={assign.isPending}>
              {assign.isPending ? 'Asignando…' : 'Asignar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Pause modal ─────────────────────────────────────────────────────────────

function PauseModal({
  membership,
  onClose,
}: {
  membership: Membership;
  onClose: () => void;
}) {
  const pause = usePauseMembership(membership.memberId);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt,   setEndsAt]   = useState('');
  const [reason,   setReason]   = useState('');
  const [error,    setError]    = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!startsAt || !endsAt) { setError('Las fechas son requeridas.'); return; }
    try {
      await pause.mutateAsync({ id: membership.id, data: { startsAt, endsAt, reason: reason || undefined } });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al pausar');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-base font-semibold text-slate-900">Pausar membresía</h3>
        <p className="mt-1 text-sm text-slate-500">
          Plan: <span className="font-medium">{membership.plan?.name}</span>
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="startsAt">Desde <span className="text-red-500">*</span></Label>
              <Input id="startsAt" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endsAt">Hasta <span className="text-red-500">*</span></Label>
              <Input id="endsAt" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Motivo</Label>
            <Input id="reason" placeholder="Ej: Lesión, vacaciones…" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancelar</Button>
            <Button type="submit" className="flex-1" disabled={pause.isPending}>
              {pause.isPending ? 'Pausando…' : 'Pausar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Member row with their memberships ───────────────────────────────────────

const AVATAR_COLORS = ['bg-blue-500','bg-purple-500','bg-emerald-500','bg-amber-500','bg-rose-500','bg-cyan-500'];
function avatarColor(s: string) { return AVATAR_COLORS[s.charCodeAt(0) % AVATAR_COLORS.length]; }

function MemberMembershipsRow({ member, statusFilter }: { member: Member; statusFilter: string }) {
  const { data: memberships } = useMemberMemberships(member.id) as { data: Membership[] | undefined };
  const resume = useResumeMembership(member.id);
  const cancel = useCancelMembership(member.id);
  const [pauseTarget, setPauseTarget] = useState<Membership | null>(null);

  const filtered = useMemo(
    () => (memberships ?? []).filter((m) => statusFilter === 'all' || m.status === statusFilter),
    [memberships, statusFilter],
  );

  if (!filtered.length) return null;

  const fullName = `${member.firstName} ${member.lastName}`;

  return (
    <>
      {filtered.map((ms) => (
        <tr key={ms.id} className="hover:bg-slate-50 transition-colors group">
          {/* Member */}
          <td className="px-6 py-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${avatarColor(fullName)}`}>
                {getInitials(fullName)}
              </div>
              <Link href={`/members/${member.id}`} className="text-sm font-medium text-slate-900 hover:text-brand-600 transition-colors">
                {fullName}
              </Link>
            </div>
          </td>

          {/* Plan */}
          <td className="px-4 py-4 text-sm text-slate-700">{ms.plan?.name ?? '—'}</td>

          {/* Dates */}
          <td className="px-4 py-4 text-xs text-slate-500 hidden lg:table-cell">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(ms.startAt)} → {formatDate(ms.endAt)}
            </span>
          </td>

          {/* Visits */}
          <td className="px-4 py-4 text-sm text-slate-600 hidden md:table-cell">
            {ms.visitsUsed}{ms.plan?.maxVisits ? `/${ms.plan.maxVisits}` : ''}
          </td>

          {/* Status */}
          <td className="px-4 py-4"><StatusBadge status={ms.status} /></td>

          {/* Actions */}
          <td className="px-4 py-4">
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {ms.status === 'active' && (
                <>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500 hover:bg-amber-50"
                    title="Pausar" onClick={() => setPauseTarget(ms)}>
                    <Pause className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:bg-red-50"
                    title="Cancelar" onClick={() => cancel.mutate(ms.id)}>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
              {ms.status !== 'active' && ms.pauses?.length > 0 && (
                <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-500 hover:bg-emerald-50"
                  title="Reanudar" onClick={() => resume.mutate(ms.id)}>
                  <Play className="h-3.5 w-3.5" />
                </Button>
              )}
              <Link href={`/members/${member.id}`}>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </td>
        </tr>
      ))}
      {pauseTarget && (
        <PauseModal membership={pauseTarget} onClose={() => setPauseTarget(null)} />
      )}
    </>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

type StatusFilter = 'all' | 'active' | 'expired' | 'cancelled';

export function MembershipsView() {
  const { data: members, isLoading } = useMembers();
  const [showAssign, setShowAssign] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');

  return (
    <>
      <PageTemplate
        title="Membresías"
        subtitle="Gestiona y consulta todas las membresías"
        actions={
          <Button size="sm" onClick={() => setShowAssign(true)}>
            <UserPlus className="h-4 w-4" />
            Asignar Plan
          </Button>
        }
      >
        {isLoading ? (
          <PageSpinner />
        ) : !members?.length ? (
          <EmptyState
            icon={<CreditCard className="h-7 w-7" />}
            title="Sin miembros aún"
            description="Primero registra un miembro para poder asignarle un plan."
            action={<Link href="/members/new"><Button size="sm">Crear Miembro</Button></Link>}
          />
        ) : (
          <div className="space-y-4">
            {/* Filter tabs */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 w-fit">
              {(['all', 'active', 'expired', 'cancelled'] as StatusFilter[]).map((s) => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === s ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                  }`}>
                  {s === 'all' ? 'Todas' : s === 'active' ? 'Activas' : s === 'expired' ? 'Expiradas' : 'Canceladas'}
                </button>
              ))}
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Miembro</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Plan</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Vigencia</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Visitas</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado</th>
                    <th className="px-4 py-3.5 w-28" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => (
                    <MemberMembershipsRow key={m.id} member={m} statusFilter={statusFilter} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </PageTemplate>

      {showAssign && <AssignPanel onClose={() => setShowAssign(false)} />}
    </>
  );
}
