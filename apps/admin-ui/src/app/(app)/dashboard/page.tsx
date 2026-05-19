import { Users, CreditCard, AlertTriangle, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  PageTemplate,
  StatsGrid,
  ContentGrid,
  MainColumn,
  SideColumn,
} from '@/components/template/page-template';
import { StatsCard } from '@/components/dashboard/stats-card';
import { PlanDistribution } from '@/components/dashboard/plan-distribution';
import { RecentActivity, type ActivityItem } from '@/components/dashboard/recent-activity';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { OptimizedFlowBanner } from '@/components/dashboard/optimized-flow-banner';
import { formatCurrency } from '@/lib/utils';

// ─── Mock data — replace with real API calls via TanStack Query ──────────────

const stats = {
  totalMembers: 342,
  activeMembers: 298,
  expiringIn7Days: 15,
  monthlyRevenue: 234500,
  membersGrowth: '+28 este mes',
  activePercent: '87% del total',
  revenueGrowth: '+12% vs mes anterior',
};

const planData = [
  { name: 'Básica',      value: 145, percent: 42 },
  { name: 'Premium',     value: 128, percent: 37 },
  { name: 'VIP',         value: 25,  percent: 7  },
  { name: 'Pase de Día', value: 44,  percent: 13 },
];

const recentActivity: ActivityItem[] = [
  { id: '1', memberName: 'María González',  action: 'nueva_membresia', date: '2026-03-31T10:30:00Z' },
  { id: '2', memberName: 'Carlos Ramírez',  action: 'renovacion',      date: '2026-03-31T09:15:00Z' },
  { id: '3', memberName: 'Laura Martínez',  action: 'pago',            date: '2026-03-30T16:45:00Z' },
  { id: '4', memberName: 'Ana Torres',      action: 'cancelacion',     date: '2026-03-30T14:20:00Z' },
  { id: '5', memberName: 'Jorge Mendoza',   action: 'nueva_membresia', date: '2026-03-29T11:00:00Z' },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  return (
    <PageTemplate
      title="Dashboard"
      subtitle="Bienvenido. Estás listo para crear membresías de forma rápida y eficiente."
      actions={
        <Button size="sm">
          <Users className="h-4 w-4" />
          Nuevo Miembro
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Stats row */}
        <StatsGrid>
          <StatsCard
            title="Miembros Totales"
            value={stats.totalMembers}
            subtitle={stats.membersGrowth}
            trend="up"
            iconBg="bg-blue-50"
            icon={<Users className="h-6 w-6 text-blue-600" />}
          />
          <StatsCard
            title="Membresías Activas"
            value={stats.activeMembers}
            subtitle={stats.activePercent}
            trend="up"
            iconBg="bg-emerald-50"
            icon={<CreditCard className="h-6 w-6 text-emerald-600" />}
          />
          <StatsCard
            title="Por Vencer (7 días)"
            value={stats.expiringIn7Days}
            subtitle="Requieren atención"
            trend="down"
            iconBg="bg-amber-50"
            icon={<AlertTriangle className="h-6 w-6 text-amber-600" />}
          />
          <StatsCard
            title="Ingresos del Mes"
            value={formatCurrency(stats.monthlyRevenue)}
            subtitle={stats.revenueGrowth}
            trend="up"
            iconBg="bg-purple-50"
            icon={<DollarSign className="h-6 w-6 text-purple-600" />}
          />
        </StatsGrid>

        {/* Main content */}
        <ContentGrid>
          <MainColumn>
            <PlanDistribution data={planData} />
            <RecentActivity items={recentActivity} />
          </MainColumn>

          <SideColumn>
            <OptimizedFlowBanner />
            <QuickActions />
          </SideColumn>
        </ContentGrid>
      </div>
    </PageTemplate>
  );
}
