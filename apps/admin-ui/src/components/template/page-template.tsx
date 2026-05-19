import * as React from 'react';
import { Header } from '@/components/layout/header';
import { cn } from '@/lib/utils';

interface PageTemplateProps {
  title: string;
  subtitle?: string;
  /** Buttons / actions shown top-right, next to the header */
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Standard page shell used by every route.
 * Renders the top header + a scrollable content area.
 * Actions (buttons) are placed in the header right slot via a portal-like
 * approach: pass them as `actions` and they appear top-right.
 */
export function PageTemplate({
  title,
  subtitle,
  actions,
  children,
  className,
}: PageTemplateProps) {
  return (
    <div className="flex flex-1 flex-col min-h-0">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-8 py-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-3">{actions}</div>}
      </div>
      <main className={cn('flex-1 overflow-y-auto bg-slate-50 p-8', className)}>
        {children}
      </main>
    </div>
  );
}

/**
 * Two-column grid for stat cards — responsive: 1 col on mobile, 2 on md, 4 on xl.
 */
export function StatsGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {children}
    </div>
  );
}

/**
 * Two-column content grid (main + sidebar).
 */
export function ContentGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {children}
    </div>
  );
}

/**
 * Main column (takes 2/3 of ContentGrid).
 */
export function MainColumn({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('lg:col-span-2 space-y-6', className)}>{children}</div>;
}

/**
 * Side column (takes 1/3 of ContentGrid).
 */
export function SideColumn({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('space-y-6', className)}>{children}</div>;
}
