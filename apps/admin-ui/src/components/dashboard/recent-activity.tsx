import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getInitials, formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';

export interface ActivityItem {
  id: string;
  memberName: string;
  action: 'nueva_membresia' | 'renovacion' | 'pago' | 'cancelacion' | 'pausa';
  date: string;
}

const ACTION_LABELS: Record<ActivityItem['action'], string> = {
  nueva_membresia: 'Nueva membresía',
  renovacion: 'Renovación',
  pago: 'Pago realizado',
  cancelacion: 'Cancelación',
  pausa: 'Membresía pausada',
};

const ACTION_VARIANTS: Record<ActivityItem['action'], 'active' | 'default' | 'warning' | 'cancelled' | 'expired'> = {
  nueva_membresia: 'active',
  renovacion: 'default',
  pago: 'active',
  cancelacion: 'cancelled',
  pausa: 'warning',
};

const AVATAR_COLORS = [
  'bg-blue-500',
  'bg-purple-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-500',
];

function avatarColor(name: string) {
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
}

interface RecentActivityProps {
  items: ActivityItem[];
}

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold text-slate-900">
          Actividad Reciente
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
              <div
                className={cn(
                  'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white',
                  avatarColor(item.memberName),
                )}
              >
                {getInitials(item.memberName)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{item.memberName}</p>
                <p className="text-xs text-slate-500 mt-0.5">{formatDate(item.date)}</p>
              </div>
              <Badge variant={ACTION_VARIANTS[item.action]}>
                {ACTION_LABELS[item.action]}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
