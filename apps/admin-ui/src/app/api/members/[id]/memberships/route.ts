import { NextRequest, NextResponse } from 'next/server';
import { getTokenOrUnauthorized, forwardToService } from '@/lib/api/server';

const MEMBERSHIP_URL = process.env.MEMBERSHIP_SERVICE_URL ?? 'http://localhost:3002';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  return forwardToService(`${MEMBERSHIP_URL}/member-memberships/member/${params.id}`, { token });
}
