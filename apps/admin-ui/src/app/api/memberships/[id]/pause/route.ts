import { NextRequest, NextResponse } from 'next/server';
import { getTokenOrUnauthorized, forwardToService } from '@/lib/api/server';

const MS_URL = process.env.MEMBERSHIP_SERVICE_URL ?? 'http://localhost:3002';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  const body = await req.text();
  return forwardToService(`${MS_URL}/member-memberships/${params.id}/pause`, { token, method: 'POST', body });
}
