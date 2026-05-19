import * as React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  iconBg?: string;
}

export function StatsCard({ title, value, subtitle, icon, trend = 'neutral', iconBg = 'bg-brand-50' }: StatsCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tracking-tight">{value}</p>
            <div className="mt-2 flex items-center gap-1.5">
              {trend === 'up' && <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />}
              {trend === 'down' && <TrendingDown className="h-3.5 w-3.5 text-red-500" />}
              <p
                className={cn(
                  'text-xs font-medium',
                  trend === 'up' && 'text-emerald-600',
                  trend === 'down' && 'text-red-600',
                  trend === 'neutral' && 'text-slate-500',
                )}
              >
                {subtitle}
              </p>
            </div>
          </div>
          <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', iconBg)}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
