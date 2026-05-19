'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { UserPlus, Users, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { PageSpinner } from '@/components/ui/spinner';
import { MemberTable } from '@/components/members/member-table';
import { PageTemplate } from '@/components/template/page-template';
import { useMembers, useDeleteMember } from '@/lib/hooks/use-members';
import type { Member } from '@/lib/api/client';

type StatusFilter = 'all' | 'active' | 'inactive';

export function MembersView() {
  const { data: members, isLoading, isError } = useMembers();
  const deleteMember = useDeleteMember();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  const filtered = useMemo(() => {
    if (!members) return [];
    return members.filter((m) => {
      const name = `${m.firstName} ${m.lastName} ${m.email ?? ''}`.toLowerCase();
      const matchSearch = !search || name.includes(search.toLowerCase());
      const matchStatus = statusFilter === 'all' || m.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [members, search, statusFilter]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    await deleteMember.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  }

  return (
    <>
      <PageTemplate
        title="Miembros"
        subtitle={members ? `${members.length} miembros registrados` : ''}
        actions={
          <Link href="/members/new">
            <Button size="sm">
              <UserPlus className="h-4 w-4" />
              Nuevo Miembro
            </Button>
          </Link>
        }
      >
        {isLoading ? (
          <PageSpinner />
        ) : isError ? (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title="Error al cargar miembros"
            description="No se pudo conectar con el servicio. Intenta recargar la página."
          />
        ) : (
          <div className="space-y-4">
            {/* Search + filter bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Buscar por nombre o email…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Status tabs */}
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
                {(['all', 'active', 'inactive'] as StatusFilter[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      statusFilter === s
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {s === 'all' ? 'Todos' : s === 'active' ? 'Activos' : 'Inactivos'}
                  </button>
                ))}
              </div>

              {filtered.length !== members?.length && (
                <p className="text-xs text-slate-500">
                  {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>

            {/* Table or empty */}
            {filtered.length === 0 ? (
              <EmptyState
                icon={<Users className="h-7 w-7" />}
                title={search ? 'Sin resultados' : 'Sin miembros aún'}
                description={
                  search
                    ? `No hay miembros que coincidan con "${search}".`
                    : 'Crea el primer miembro de tu gimnasio.'
                }
                action={
                  !search ? (
                    <Link href="/members/new">
                      <Button size="sm">
                        <UserPlus className="h-4 w-4" />
                        Nuevo Miembro
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <MemberTable members={filtered} onDelete={setDeleteTarget} />
            )}
          </div>
        )}
      </PageTemplate>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">¿Eliminar miembro?</h3>
            <p className="mt-2 text-sm text-slate-500">
              Vas a eliminar a{' '}
              <span className="font-medium text-slate-900">
                {deleteTarget.firstName} {deleteTarget.lastName}
              </span>
              . Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDeleteTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={confirmDelete}
                disabled={deleteMember.isPending}
              >
                {deleteMember.isPending ? 'Eliminando…' : 'Eliminar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
