'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { Member } from '@/lib/api/client';

const schema = z.object({
  firstName:   z.string().min(1, 'Requerido'),
  lastName:    z.string().min(1, 'Requerido'),
  email:       z.string().email('Email inválido').or(z.literal('')).optional(),
  dateOfBirth: z.string().optional(),
  status:      z.enum(['active', 'inactive']).optional(),
});

export type MemberFormValues = z.infer<typeof schema>;

interface MemberFormProps {
  defaultValues?: Partial<MemberFormValues>;
  onSubmit: (values: MemberFormValues) => Promise<void>;
  submitLabel?: string;
  member?: Member;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-red-500 mt-1">{message}</p>;
}

export function MemberForm({ defaultValues, onSubmit, submitLabel = 'Guardar', member }: MemberFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: member?.firstName ?? '',
      lastName: member?.lastName ?? '',
      email: member?.email ?? '',
      dateOfBirth: member?.dateOfBirth ?? '',
      status: member?.status ?? 'active',
      ...defaultValues,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Name row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">Nombre <span className="text-red-500">*</span></Label>
          <Input
            id="firstName"
            placeholder="María"
            {...register('firstName')}
            className={cn(errors.firstName && 'border-red-400 focus:ring-red-400')}
          />
          <FieldError message={errors.firstName?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Apellido <span className="text-red-500">*</span></Label>
          <Input
            id="lastName"
            placeholder="González"
            {...register('lastName')}
            className={cn(errors.lastName && 'border-red-400 focus:ring-red-400')}
          />
          <FieldError message={errors.lastName?.message} />
        </div>
      </div>

      {/* Email */}
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="maria@ejemplo.com"
          {...register('email')}
          className={cn(errors.email && 'border-red-400 focus:ring-red-400')}
        />
        <FieldError message={errors.email?.message} />
      </div>

      {/* DOB + status */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dateOfBirth">Fecha de nacimiento</Label>
          <Input
            id="dateOfBirth"
            type="date"
            {...register('dateOfBirth')}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="status">Estado</Label>
          <select
            id="status"
            {...register('status')}
            className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="active">Activo</option>
            <option value="inactive">Inactivo</option>
          </select>
        </div>
      </div>

      <div className="pt-2">
        <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
