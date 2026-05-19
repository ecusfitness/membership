import { NextRequest, NextResponse } from 'next/server';
import { getTokenOrUnauthorized, forwardToService } from '@/lib/api/server';

const MS_URL = process.env.MEMBERSHIP_SERVICE_URL ?? 'http://localhost:3002';

export async function GET(req: NextRequest) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  return forwardToService(`${MS_URL}/plans`, { token });
}

export async function POST(req: NextRequest) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  const body = await req.text();
  return forwardToService(`${MS_URL}/plans`, { token, method: 'POST', body });
}
