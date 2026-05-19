import Link from 'next/link';
import { ArrowRight, UserPlus, CreditCard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const actions = [
  {
    title: 'Crear Nueva Membresía',
    description: 'Registra un nuevo miembro en menos de 2 minutos',
    href: '/memberships/new',
    icon: UserPlus,
    iconBg: 'bg-brand-600',
  },
  {
    title: 'Ver Todas las Membresías',
    description: 'Gestiona y consulta todas las membresías activas',
    href: '/memberships',
    icon: CreditCard,
    iconBg: 'bg-slate-700',
  },
];

export function QuickActions() {
  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Acciones Rápidas</h2>
      <div className="space-y-3">
        {actions.map((action) => (
          <Link key={action.href} href={action.href}>
            <Card className="hover:shadow-md transition-all hover:border-brand-200 cursor-pointer group">
              <CardContent className="flex items-center gap-4 p-5">
                <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${action.iconBg}`}>
                  <action.icon className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
                    {action.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{action.description}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-brand-600 transition-colors flex-shrink-0" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
