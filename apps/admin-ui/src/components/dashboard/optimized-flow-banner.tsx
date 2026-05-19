import { Zap, Save, Keyboard, ListOrdered } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const features = [
  { icon: ListOrdered, label: '4 pasos claros' },
  { icon: Save,        label: 'Autoguardado' },
  { icon: Keyboard,    label: 'Atajos de teclado' },
  { icon: Zap,         label: 'Menos de 2 min' },
];

export function OptimizedFlowBanner() {
  return (
    <Card className="border-brand-100 bg-gradient-to-br from-brand-50 to-white">
      <CardContent className="p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Sistema Optimizado para Ti</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Flujo de 4 pasos para registrar membresías en horas pico
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {features.map((f) => (
            <div key={f.label} className="flex items-center gap-2 rounded-lg bg-white border border-brand-100 px-3 py-2">
              <f.icon className="h-3.5 w-3.5 text-brand-600 flex-shrink-0" />
              <span className="text-xs font-medium text-slate-700">{f.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
