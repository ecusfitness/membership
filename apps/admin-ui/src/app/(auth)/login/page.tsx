import { Suspense } from 'react';
import { Dumbbell, ShieldCheck, Users, Zap } from 'lucide-react';
import { LoginForm } from './login-form';

const features = [
  { icon: Users,       label: 'Gestión de miembros'       },
  { icon: ShieldCheck, label: 'Control de acceso'          },
  { icon: Zap,         label: 'Registro en menos de 2 min' },
];

export default function LoginPage() {
  return (
    <div className="flex min-h-screen">
      {/* ── Left panel – branding ───────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-brand-900 via-brand-800 to-slate-900 relative overflow-hidden">
        {/* background circles */}
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-brand-700/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-brand-500/10 blur-3xl" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
            <Dumbbell className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white">MembershipOS</span>
        </div>

        {/* Hero text */}
        <div className="relative space-y-6">
          <h1 className="text-4xl font-bold text-white leading-snug">
            Sistema de gestión<br />
            <span className="text-brand-300">de membresías</span>
          </h1>
          <p className="text-base text-slate-300 max-w-sm">
            Administra miembros, planes y acceso de tu gimnasio desde un solo lugar.
          </p>
          <ul className="space-y-3">
            {features.map((f) => (
              <li key={f.label} className="flex items-center gap-3 text-sm text-slate-300">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10">
                  <f.icon className="h-4 w-4 text-brand-300" />
                </div>
                {f.label}
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} MembershipOS. Todos los derechos reservados.
        </p>
      </div>

      {/* ── Right panel – form ──────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 lg:px-16">
        {/* Mobile logo */}
        <div className="mb-10 flex items-center gap-3 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <Dumbbell className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">MembershipOS</span>
        </div>

        <div className="w-full max-w-sm">
          {/* Heading */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white">Bienvenido</h2>
            <p className="mt-2 text-sm text-slate-400">
              Ingresa tu API key para acceder al panel de gestión.
            </p>
          </div>

          {/* Form — wrapped in Suspense for useSearchParams */}
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>

          {/* Help */}
          <p className="mt-6 text-center text-xs text-slate-500">
            ¿No tienes una API key?{' '}
            <span className="text-slate-400">
              Contacta al administrador de tu cuenta.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
