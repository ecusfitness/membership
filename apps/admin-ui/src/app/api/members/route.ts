import { NextRequest, NextResponse } from 'next/server';
import { getTokenOrUnauthorized, forwardToService } from '@/lib/api/server';

const MEMBER_URL = process.env.MEMBER_SERVICE_URL ?? 'http://localhost:3001';

export async function GET(req: NextRequest) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  return forwardToService(`${MEMBER_URL}/members`, { token });
}

export async function POST(req: NextRequest) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  const body = await req.text();
  return forwardToService(`${MEMBER_URL}/members`, { token, method: 'POST', body });
}
