'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

const PLAN_COLORS = {
  'Básica':     { fill: '#3b82f6', light: '#dbeafe' },
  'Premium':    { fill: '#8b5cf6', light: '#ede9fe' },
  'VIP':        { fill: '#f59e0b', light: '#fef3c7' },
  'Pase de Día':{ fill: '#10b981', light: '#d1fae5' },
};

const DEFAULT_COLOR = { fill: '#94a3b8', light: '#f1f5f9' };

interface PlanSlice {
  name: string;
  value: number;
  percent: number;
}

interface PlanDistributionProps {
  data: PlanSlice[];
}

export function PlanDistribution({ data }: PlanDistributionProps) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold text-slate-900">
          Distribución por Tipo de Plan
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          {/* Donut chart */}
          <div className="h-44 w-full sm:w-44 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {data.map((entry) => {
                    const color = (PLAN_COLORS as Record<string, typeof DEFAULT_COLOR>)[entry.name] ?? DEFAULT_COLOR;
                    return <Cell key={entry.name} fill={color.fill} />;
                  })}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${value} miembros`, '']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend list */}
          <div className="flex-1 space-y-3">
            {data.map((entry) => {
              const color = (PLAN_COLORS as Record<string, typeof DEFAULT_COLOR>)[entry.name] ?? DEFAULT_COLOR;
              const pct = total > 0 ? Math.round((entry.value / total) * 100) : entry.percent;
              return (
                <div key={entry.name} className="flex items-center gap-3">
                  <span
                    className="inline-block h-3 w-3 flex-shrink-0 rounded-full"
                    style={{ backgroundColor: color.fill }}
                  />
                  <span className="flex-1 text-sm text-slate-700">{entry.name}</span>
                  <span className="text-sm font-semibold text-slate-900">{entry.value}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: color.light, color: color.fill }}
                  >
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
