import { NextRequest, NextResponse } from 'next/server';
import { getTokenOrUnauthorized, forwardToService } from '@/lib/api/server';

const MEMBER_URL = process.env.MEMBER_SERVICE_URL ?? 'http://localhost:3001';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  return forwardToService(`${MEMBER_URL}/members/${params.id}`, { token });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  const body = await req.text();
  return forwardToService(`${MEMBER_URL}/members/${params.id}`, { token, method: 'PATCH', body });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const token = getTokenOrUnauthorized(req);
  if (token instanceof NextResponse) return token;
  return forwardToService(`${MEMBER_URL}/members/${params.id}`, { token, method: 'DELETE' });
}
