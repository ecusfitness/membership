'use client';

import { useState } from 'react';
import {
  ClipboardList, Plus, Trash2, Clock, Users, Calendar, Infinity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageSpinner } from '@/components/ui/spinner';
import { PageTemplate } from '@/components/template/page-template';
import { usePlans, useCreatePlan, useDeletePlan } from '@/lib/hooks/use-plans';
import type { Plan } from '@/lib/api/client';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { cn } from '@/lib/utils';

// ─── Constants ───────────────────────────────────────────────────────────────

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const DURATION_LABELS: Record<string, string> = {
  monthly: 'Mensual (30 días)',
  annual:  'Anual (365 días)',
  custom:  'Personalizado',
};

// ─── Form schema ─────────────────────────────────────────────────────────────

const windowSchema = z.object({
  dayOfWeek: z.coerce.number().min(0).max(6),
  startTime: z.string().min(1, 'Requerido'),
  endTime:   z.string().min(1, 'Requerido'),
});

const planSchema = z.object({
  name:         z.string().min(1, 'Requerido'),
  durationType: z.enum(['monthly', 'annual', 'custom']),
  durationDays: z.coerce.number().min(1).optional(),
  maxVisits:    z.coerce.number().min(0).optional().or(z.literal('')),
  minAge:       z.coerce.number().min(0).optional().or(z.literal('')),
  maxAge:       z.coerce.number().min(0).optional().or(z.literal('')),
  accessWindows: z.array(windowSchema),
});

type PlanFormValues = z.infer<typeof planSchema>;

// ─── Plan card ───────────────────────────────────────────────────────────────

function PlanCard({ plan, onDelete }: { plan: Plan; onDelete: () => void }) {
  const hasWindows = plan.accessWindows?.length > 0;
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-start justify-between pb-3">
        <div>
          <h3 className="font-semibold text-slate-900">{plan.name}</h3>
          <Badge variant="default" className="mt-1">
            {DURATION_LABELS[plan.durationType] ?? plan.durationType}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50 flex-shrink-0"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-slate-600">
        {plan.durationType === 'custom' && plan.durationDays && (
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {plan.durationDays} días
          </div>
        )}
        <div className="flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-slate-400" />
          {plan.maxVisits != null && plan.maxVisits > 0
            ? `Máx. ${plan.maxVisits} visitas`
            : <span className="flex items-center gap-1"><Infinity className="h-3 w-3" /> Visitas ilimitadas</span>
          }
        </div>
        {(plan.minAge != null || plan.maxAge != null) && (
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-xs">Edad:</span>
            {plan.minAge ?? '—'} – {plan.maxAge ?? '—'} años
          </div>
        )}
        {hasWindows && (
          <div className="flex items-start gap-2 pt-1 border-t border-slate-100">
            <Clock className="h-3.5 w-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
            <div className="flex flex-wrap gap-1">
              {plan.accessWindows.map((w, i) => (
                <span key={i} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                  {DAYS[w.dayOfWeek]} {w.startTime}–{w.endTime}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Create form (slide-in panel) ────────────────────────────────────────────

function CreatePlanPanel({ onClose }: { onClose: () => void }) {
  const createPlan = useCreatePlan();
  const {
    register, handleSubmit, watch, control,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      durationType: 'monthly',
      accessWindows: [],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'accessWindows' });
  const durationType = watch('durationType');

  async function onSubmit(values: PlanFormValues) {
    await createPlan.mutateAsync({
      name: values.name,
      durationType: values.durationType,
      durationDays: values.durationDays || undefined,
      maxVisits:    values.maxVisits === '' ? undefined : Number(values.maxVisits) || undefined,
      minAge:       values.minAge    === '' ? undefined : Number(values.minAge)    || undefined,
      maxAge:       values.maxAge    === '' ? undefined : Number(values.maxAge)    || undefined,
      accessWindows: values.accessWindows,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-md bg-white shadow-2xl flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Nuevo Plan</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>✕</Button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col p-6 gap-5">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre del plan <span className="text-red-500">*</span></Label>
            <Input id="name" placeholder="Ej: Mensualidad Premium" {...register('name')}
              className={cn(errors.name && 'border-red-400')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          {/* Duration type */}
          <div className="space-y-1.5">
            <Label>Tipo de duración <span className="text-red-500">*</span></Label>
            <div className="grid grid-cols-3 gap-2">
              {(['monthly', 'annual', 'custom'] as const).map((type) => (
                <label key={type} className={cn(
                  'flex cursor-pointer items-center justify-center rounded-lg border-2 p-2.5 text-xs font-medium transition-colors',
                  durationType === type
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300',
                )}>
                  <input type="radio" className="sr-only" value={type} {...register('durationType')} />
                  {type === 'monthly' ? 'Mensual' : type === 'annual' ? 'Anual' : 'Custom'}
                </label>
              ))}
            </div>
          </div>

          {/* Duration days (custom only) */}
          {durationType === 'custom' && (
            <div className="space-y-1.5">
              <Label htmlFor="durationDays">Días de duración</Label>
              <Input id="durationDays" type="number" min={1} placeholder="30"
                {...register('durationDays')} />
            </div>
          )}

          {/* Limits row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="maxVisits">Máx. visitas</Label>
              <Input id="maxVisits" type="number" min={0} placeholder="∞" {...register('maxVisits')} />
              <p className="text-xs text-slate-400">Vacío = ilimitado</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="minAge">Edad mín.</Label>
              <Input id="minAge" type="number" min={0} placeholder="—" {...register('minAge')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maxAge">Edad máx.</Label>
              <Input id="maxAge" type="number" min={0} placeholder="—" {...register('maxAge')} />
            </div>
          </div>

          {/* Access windows */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Ventanas de acceso</Label>
              <Button type="button" variant="ghost" size="sm"
                onClick={() => append({ dayOfWeek: 1, startTime: '06:00', endTime: '22:00' })}>
                <Plus className="h-3.5 w-3.5" /> Agregar
              </Button>
            </div>
            {fields.length === 0 && (
              <p className="text-xs text-slate-400">Sin restricciones de horario — acceso libre.</p>
            )}
            {fields.map((field, idx) => (
              <div key={field.id} className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">
                <select {...register(`accessWindows.${idx}.dayOfWeek`)}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-brand-500">
                  {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                </select>
                <Input type="time" {...register(`accessWindows.${idx}.startTime`)}
                  className="h-8 text-xs w-24 px-2" />
                <span className="text-slate-400 text-xs">—</span>
                <Input type="time" {...register(`accessWindows.${idx}.endTime`)}
                  className="h-8 text-xs w-24 px-2" />
                <Button type="button" variant="ghost" size="icon"
                  className="h-7 w-7 flex-shrink-0 text-red-400 hover:text-red-600"
                  onClick={() => remove(idx)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando…' : 'Crear Plan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export function PlansView() {
  const { data: plans, isLoading } = usePlans();
  const deletePlan = useDeletePlan();
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null);

  return (
    <>
      <PageTemplate
        title="Planes"
        subtitle={plans ? `${plans.length} planes configurados` : ''}
        actions={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            Nuevo Plan
          </Button>
        }
      >
        {isLoading ? (
          <PageSpinner />
        ) : !plans || plans.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-7 w-7" />}
            title="Sin planes aún"
            description="Crea el primer plan de membresía para tu gimnasio."
            action={
              <Button size="sm" onClick={() => setShowCreate(true)}>
                <Plus className="h-4 w-4" /> Nuevo Plan
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onDelete={() => setDeleteTarget(plan)} />
            ))}
          </div>
        )}
      </PageTemplate>

      {showCreate && <CreatePlanPanel onClose={() => setShowCreate(false)} />}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">¿Eliminar plan?</h3>
            <p className="mt-2 text-sm text-slate-500">
              Vas a eliminar el plan{' '}
              <span className="font-medium text-slate-900">"{deleteTarget.name}"</span>.
              Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={deletePlan.isPending}
                onClick={async () => {
                  await deletePlan.mutateAsync(deleteTarget.id);
                  setDeleteTarget(null);
                }}
              >
                {deletePlan.isPending ? 'Eliminando…' : 'Eliminar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
