'use client';

import Link from 'next/link';
import { MoreHorizontal, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getInitials, formatDate } from '@/lib/utils';
import type { Member } from '@/lib/api/client';

interface MemberTableProps {
  members: Member[];
  onDelete: (member: Member) => void;
}

const AVATAR_COLORS = [
  'bg-blue-500', 'bg-purple-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-rose-500', 'bg-cyan-500',
];

function avatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

export function MemberTable({ members, onDelete }: MemberTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50">
            <th className="px-6 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Miembro
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">
              Email
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">
              Registro
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Estado
            </th>
            <th className="px-4 py-3.5 w-16" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {members.map((m) => {
            const fullName = `${m.firstName} ${m.lastName}`;
            return (
              <tr key={m.id} className="hover:bg-slate-50 transition-colors group">
                {/* Avatar + name */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${avatarColor(fullName)}`}
                    >
                      {getInitials(fullName)}
                    </div>
                    <div>
                      <Link
                        href={`/members/${m.id}`}
                        className="font-medium text-slate-900 hover:text-brand-600 transition-colors"
                      >
                        {fullName}
                      </Link>
                      {m.externalMywellnessId && (
                        <p className="text-xs text-slate-400 mt-0.5">MyWellness #{m.externalMywellnessId.slice(0, 8)}</p>
                      )}
                    </div>
                  </div>
                </td>

                {/* Email */}
                <td className="px-4 py-4 text-slate-600 hidden md:table-cell">
                  {m.email ?? <span className="text-slate-300">—</span>}
                </td>

                {/* Created */}
                <td className="px-4 py-4 text-slate-500 hidden lg:table-cell">
                  {formatDate(m.createdAt)}
                </td>

                {/* Status */}
                <td className="px-4 py-4">
                  <Badge variant={m.status === 'active' ? 'active' : 'expired'}>
                    {m.status === 'active' ? 'Activo' : 'Inactivo'}
                  </Badge>
                </td>

                {/* Actions */}
                <td className="px-4 py-4">
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href={`/members/${m.id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-400 hover:text-red-600 hover:bg-red-50"
                      onClick={() => onDelete(m)}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
