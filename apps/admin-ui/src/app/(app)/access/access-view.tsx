'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  ShieldCheck, ShieldX, Search, Loader2,
  CreditCard, Clock, UserX, Calendar, Repeat2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageTemplate } from '@/components/template/page-template';
import { useMembers } from '@/lib/hooks/use-members';
import { useQueryClient } from '@tanstack/react-query';
import { formatDate } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ValidationResult {
  allowed: boolean;
  reason?: string;
  membershipId?: string;
}

interface CheckInResult extends ValidationResult {
  /** Present on check-in; omitted on validate-only */
  visit?: { membershipId: string; visitsUsed: number } | null;
}

// ─── Deny reason labels ───────────────────────────────────────────────────────

const DENY_REASONS: Record<string, { label: string; icon: React.ReactNode }> = {
  no_active_membership:  { label: 'Sin membresía activa',         icon: <CreditCard className="h-5 w-5" /> },
  outside_access_window: { label: 'Fuera del horario permitido',  icon: <Clock className="h-5 w-5" /> },
  age_not_allowed:       { label: 'Restricción de edad',          icon: <UserX className="h-5 w-5" /> },
  membership_paused:     { label: 'Membresía pausada',            icon: <Repeat2 className="h-5 w-5" /> },
  expired:               { label: 'Membresía expirada',           icon: <Calendar className="h-5 w-5" /> },
  visit_limit_reached:   { label: 'Límite de visitas alcanzado',  icon: <CreditCard className="h-5 w-5" /> },
  member_inactive:       { label: 'Miembro inactivo',             icon: <UserX className="h-5 w-5" /> },
};

// ─── Result display ───────────────────────────────────────────────────────────

function ResultCard({ result, memberName }: { result: CheckInResult | null; memberName: string }) {
  if (!result) return null;

  if (result.allowed) {
    return (
      <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 p-8 text-center animate-in fade-in duration-300">
        <div className="flex justify-center mb-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <ShieldCheck className="h-10 w-10 text-emerald-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-emerald-800">¡Acceso Permitido!</h2>
        <p className="mt-1 text-emerald-600 font-medium">{memberName}</p>
        {result.visit && (
          <p className="mt-3 text-sm text-emerald-600">
            Visita registrada · Total: <span className="font-semibold">{result.visit.visitsUsed}</span>
          </p>
        )}
        {result.membershipId && (
          <p className="mt-1 text-xs text-emerald-500 font-mono">
            {result.membershipId.slice(0, 8)}…
          </p>
        )}
      </div>
    );
  }

  const denial = DENY_REASONS[result.reason ?? ''] ?? { label: result.reason ?? 'Acceso denegado', icon: <ShieldX className="h-5 w-5" /> };

  return (
    <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-8 text-center animate-in fade-in duration-300">
      <div className="flex justify-center mb-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
          <ShieldX className="h-10 w-10 text-red-600" />
        </div>
      </div>
      <h2 className="text-2xl font-bold text-red-800">Acceso Denegado</h2>
      <p className="mt-1 text-red-600 font-medium">{memberName}</p>
      <div className="mt-4 flex items-center justify-center gap-2 text-red-700">
        {denial.icon}
        <span className="text-sm font-medium">{denial.label}</span>
      </div>
    </div>
  );
}

// ─── History item ─────────────────────────────────────────────────────────────

interface HistoryEntry {
  id: string;
  memberName: string;
  memberId: string;
  result: CheckInResult;
  at: Date;
  mode: 'validate' | 'check-in';
}

function HistoryRow({ entry }: { entry: HistoryEntry }) {
  return (
    <div className="flex items-center gap-3 rounded-lg px-4 py-3 hover:bg-slate-50 transition-colors">
      <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
        entry.result.allowed ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
      }`}>
        {entry.result.allowed
          ? <ShieldCheck className="h-4 w-4" />
          : <ShieldX className="h-4 w-4" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 truncate">{entry.memberName}</p>
        <p className="text-xs text-slate-400">
          {entry.result.allowed
            ? (entry.mode === 'check-in' ? 'Check-in registrado' : 'Validación OK')
            : (DENY_REASONS[entry.result.reason ?? '']?.label ?? entry.result.reason)
          }
        </p>
      </div>
      <p className="text-xs text-slate-400 flex-shrink-0">
        {entry.at.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </p>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function AccessView() {
  const { data: members } = useMembers();
  const qc = useQueryClient();

  const [memberId, setMemberId]   = useState('');
  const [search,   setSearch]     = useState('');
  const [mode,     setMode]       = useState<'validate' | 'check-in'>('check-in');
  const [loading,  setLoading]    = useState(false);
  const [result,   setResult]     = useState<CheckInResult | null>(null);
  const [history,  setHistory]    = useState<HistoryEntry[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  // Focus search on mount
  useEffect(() => { searchRef.current?.focus(); }, []);

  const filteredMembers = members?.filter((m) => {
    if (!search) return false;
    return `${m.firstName} ${m.lastName} ${m.email ?? ''}`.toLowerCase().includes(search.toLowerCase());
  }) ?? [];

  const selectedMember = members?.find((m) => m.id === memberId);

  const handleCheck = useCallback(async () => {
    if (!memberId) return;
    setLoading(true);
    setResult(null);

    try {
      const endpoint = mode === 'check-in' ? '/api/access/check-in' : '/api/access/validate';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      });
      const data = await res.json() as CheckInResult;
      setResult(data);

      const memberName = selectedMember
        ? `${selectedMember.firstName} ${selectedMember.lastName}`
        : 'Miembro';

      setHistory((prev) => [{
        id: crypto.randomUUID(),
        memberName,
        memberId,
        result: data,
        at: new Date(),
        mode,
      }, ...prev.slice(0, 49)]);

      // Invalidate member memberships so visit count updates live
      if (data.allowed && mode === 'check-in') {
        qc.invalidateQueries({ queryKey: ['members', memberId, 'memberships'] });
      }
    } catch {
      setResult({ allowed: false, reason: 'member_inactive', visit: null });
    } finally {
      setLoading(false);
    }
  }, [memberId, mode, selectedMember, qc]);

  // Keyboard shortcut: Enter to check
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' && memberId && !loading) handleCheck();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [memberId, loading, handleCheck]);

  return (
    <PageTemplate
      title="Control de Acceso"
      subtitle="Valida el acceso de miembros en tiempo real"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* ── Left: check panel ───────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Mode toggle */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 w-fit">
            {(['check-in', 'validate'] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setResult(null); }}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  mode === m ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {m === 'check-in' ? '✓ Check-in' : '🔍 Solo validar'}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 -mt-2">
            {mode === 'check-in'
              ? 'Valida el acceso y registra la visita automáticamente.'
              : 'Solo comprueba si el miembro puede acceder, sin registrar visita.'}
          </p>

          {/* Member search */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold text-slate-900">
                Seleccionar Miembro
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  ref={searchRef}
                  placeholder="Buscar por nombre o email…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setMemberId(''); setResult(null); }}
                  className="pl-9"
                />
              </div>

              {/* Search results dropdown */}
              {filteredMembers.length > 0 && !memberId && (
                <div className="rounded-lg border border-slate-200 bg-white shadow-sm divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {filteredMembers.map((m) => (
                    <button
                      key={m.id}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-brand-50 text-left transition-colors"
                      onClick={() => { setMemberId(m.id); setSearch(`${m.firstName} ${m.lastName}`); setResult(null); }}
                    >
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                        {m.firstName[0]}{m.lastName[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{m.firstName} {m.lastName}</p>
                        {m.email && <p className="text-xs text-slate-400">{m.email}</p>}
                      </div>
                      <Badge variant={m.status === 'active' ? 'active' : 'expired'} className="ml-auto">
                        {m.status === 'active' ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected member */}
              {memberId && selectedMember && (
                <div className="flex items-center gap-3 rounded-lg bg-brand-50 border border-brand-200 px-4 py-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {selectedMember.firstName[0]}{selectedMember.lastName[0]}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">
                      {selectedMember.firstName} {selectedMember.lastName}
                    </p>
                    {selectedMember.email && <p className="text-xs text-slate-500">{selectedMember.email}</p>}
                  </div>
                  <button
                    className="text-xs text-slate-400 hover:text-slate-600"
                    onClick={() => { setMemberId(''); setSearch(''); setResult(null); searchRef.current?.focus(); }}
                  >
                    Cambiar
                  </button>
                </div>
              )}

              {/* Action button */}
              <Button
                className="w-full h-12 text-base"
                disabled={!memberId || loading}
                onClick={handleCheck}
              >
                {loading
                  ? <><Loader2 className="h-4 w-4 animate-spin" /> Verificando…</>
                  : mode === 'check-in'
                    ? <><ShieldCheck className="h-4 w-4" /> Registrar Check-in</>
                    : <><Search className="h-4 w-4" /> Validar Acceso</>
                }
              </Button>
              <p className="text-center text-xs text-slate-400">Atajo: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">Enter</kbd></p>
            </CardContent>
          </Card>

          {/* Result */}
          {selectedMember && (
            <ResultCard
              result={result}
              memberName={`${selectedMember.firstName} ${selectedMember.lastName}`}
            />
          )}
        </div>

        {/* ── Right: history ──────────────────────────────────────── */}
        <div>
          <Card className="sticky top-6">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle className="text-base font-semibold text-slate-900">
                Historial de Sesión
              </CardTitle>
              {history.length > 0 && (
                <button
                  className="text-xs text-slate-400 hover:text-slate-600"
                  onClick={() => setHistory([])}
                >
                  Limpiar
                </button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                  <ShieldCheck className="h-8 w-8 mb-2 opacity-30" />
                  <p className="text-xs">Los accesos aparecerán aquí</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[32rem] overflow-y-auto">
                  {history.map((entry) => (
                    <HistoryRow key={entry.id} entry={entry} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTemplate>
  );
}
