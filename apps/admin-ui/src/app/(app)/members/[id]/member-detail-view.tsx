'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Pencil, Save, X, CreditCard, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageTemplate, ContentGrid, MainColumn, SideColumn } from '@/components/template/page-template';
import { PageSpinner } from '@/components/ui/spinner';
import { EmptyState } from '@/components/ui/empty-state';
import { MemberForm, type MemberFormValues } from '@/components/members/member-form';
import { useMember, useUpdateMember, useMemberMemberships } from '@/lib/hooks/use-members';
import { getInitials, formatDate, formatCurrency } from '@/lib/utils';
import type { Membership } from '@/lib/api/client';

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-purple-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-rose-500', 'bg-cyan-500',
];

function avatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

function MembershipStatusBadge({ status }: { status: Membership['status'] }) {
  const map = {
    active:    { label: 'Activa',    variant: 'active' as const },
    expired:   { label: 'Expirada',  variant: 'expired' as const },
    cancelled: { label: 'Cancelada', variant: 'cancelled' as const },
  };
  const { label, variant } = map[status] ?? { label: status, variant: 'outline' as const };
  return <Badge variant={variant}>{label}</Badge>;
}

interface MemberDetailViewProps {
  memberId: string;
}

export function MemberDetailView({ memberId }: MemberDetailViewProps) {
  const router = useRouter();
  const { data: member, isLoading } = useMember(memberId);
  const { data: memberships } = useMemberMemberships(memberId) as { data: Membership[] | undefined };
  const updateMember = useUpdateMember(memberId);
  const [editing, setEditing] = useState(false);

  if (isLoading) return <PageSpinner />;
  if (!member) {
    return (
      <EmptyState
        icon={<X className="h-7 w-7" />}
        title="Miembro no encontrado"
        action={<Link href="/members"><Button variant="outline" size="sm">Volver a Miembros</Button></Link>}
      />
    );
  }

  const fullName = `${member.firstName} ${member.lastName}`;
  const activeMembership = memberships?.find((m) => m.status === 'active');

  async function handleUpdate(values: MemberFormValues) {
    await updateMember.mutateAsync({
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email || undefined,
      dateOfBirth: values.dateOfBirth || undefined,
    });
    setEditing(false);
  }

  return (
    <PageTemplate
      title={fullName}
      subtitle={member.email ?? 'Sin email registrado'}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/members">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Miembros
            </Button>
          </Link>
          {!editing && (
            <Button size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4" />
              Editar
            </Button>
          )}
        </div>
      }
    >
      <ContentGrid>
        <MainColumn>
          {/* Profile card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900">
                Perfil
              </CardTitle>
              {editing && (
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                  <X className="h-4 w-4" /> Cancelar
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {editing ? (
                <MemberForm
                  member={member}
                  onSubmit={handleUpdate}
                  submitLabel="Guardar cambios"
                />
              ) : (
                <div className="flex items-start gap-5">
                  <div className={`flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full text-xl font-bold text-white ${avatarColor(fullName)}`}>
                    {getInitials(fullName)}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                    <InfoRow label="Nombre" value={member.firstName} />
                    <InfoRow label="Apellido" value={member.lastName} />
                    <InfoRow label="Email" value={member.email} />
                    <InfoRow label="Fecha de nacimiento" value={member.dateOfBirth} />
                    <InfoRow label="Estado">
                      <Badge variant={member.status === 'active' ? 'active' : 'expired'}>
                        {member.status === 'active' ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </InfoRow>
                    <InfoRow label="Registrado" value={formatDate(member.createdAt)} />
                    {member.externalMywellnessId && (
                      <InfoRow label="ID MyWellness" value={member.externalMywellnessId} />
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Memberships history */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900">
                Historial de Membresías
              </CardTitle>
              <Link href="/memberships/new">
                <Button variant="outline" size="sm">
                  <CreditCard className="h-4 w-4" />
                  Asignar Plan
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {!memberships || memberships.length === 0 ? (
                <EmptyState
                  icon={<CreditCard className="h-6 w-6" />}
                  title="Sin membresías"
                  description="Este miembro aún no tiene ningún plan asignado."
                  className="py-10"
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {memberships.map((ms) => (
                    <li key={ms.id} className="flex items-center gap-4 px-6 py-4">
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-brand-50">
                        <CreditCard className="h-5 w-5 text-brand-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {ms.plan?.name ?? 'Plan desconocido'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {formatDate(ms.startAt)} → {formatDate(ms.endAt)}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <MembershipStatusBadge status={ms.status} />
                        <p className="text-xs text-slate-400 mt-1">
                          {ms.visitsUsed} visitas
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </MainColumn>

        <SideColumn>
          {/* Active membership summary */}
          <Card className={activeMembership ? 'border-emerald-200 bg-emerald-50/50' : ''}>
            <CardHeader>
              <CardTitle className="text-base font-semibold text-slate-900">
                Membresía Actual
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeMembership ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-lg font-bold text-slate-900">
                      {activeMembership.plan?.name}
                    </p>
                    <Badge variant="active" className="mt-1">Activa</Badge>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-emerald-100">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Vence: {formatDate(activeMembership.endAt)}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                      Visitas usadas: {activeMembership.visitsUsed}
                      {activeMembership.plan?.maxVisits ? ` / ${activeMembership.plan.maxVisits}` : ''}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-slate-500">Sin membresía activa</p>
                  <Link href="/memberships/new">
                    <Button size="sm" className="mt-3">Asignar Plan</Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Groups */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold text-slate-900">
                Grupos
              </CardTitle>
            </CardHeader>
            <CardContent>
              {member.groups.length === 0 ? (
                <p className="text-sm text-slate-400">Sin grupos asignados</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {member.groups.map((g) => (
                    <Badge key={g.id} variant="outline">{g.name}</Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </SideColumn>
      </ContentGrid>
    </PageTemplate>
  );
}

function InfoRow({
  label,
  value,
  children,
}: {
  label: string;
  value?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</p>
      <div className="mt-1 text-sm text-slate-900">
        {children ?? (value ?? <span className="text-slate-300">—</span>)}
      </div>
    </div>
  );
}
