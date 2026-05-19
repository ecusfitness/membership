'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageTemplate } from '@/components/template/page-template';
import { MemberForm, type MemberFormValues } from '@/components/members/member-form';
import { useCreateMember } from '@/lib/hooks/use-members';

export default function NewMemberPage() {
  const router = useRouter();
  const createMember = useCreateMember();

  async function handleSubmit(values: MemberFormValues) {
    const member = await createMember.mutateAsync({
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email || undefined,
      dateOfBirth: values.dateOfBirth || undefined,
    });
    router.push(`/members/${member.id}`);
  }

  return (
    <PageTemplate
      title="Nuevo Miembro"
      subtitle="Completa la información para registrar un nuevo miembro."
      actions={
        <Link href="/members">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Button>
        </Link>
      }
    >
      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-900">
              Información del miembro
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MemberForm onSubmit={handleSubmit} submitLabel="Crear Miembro" />
          </CardContent>
        </Card>
      </div>
    </PageTemplate>
  );
}
