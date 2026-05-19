import { NextRequest, NextResponse } from 'next/server';

const PLATFORM_URL = process.env.PLATFORM_SERVICE_URL ?? 'http://localhost:3000';
const COOKIE_NAME = 'membership_token';
const COOKIE_MAX_AGE = 60 * 60 * 8; // 8 hours

export async function POST(req: NextRequest) {
  const { apiKey } = await req.json() as { apiKey?: string };

  if (!apiKey || apiKey.trim().length < 10) {
    return NextResponse.json({ message: 'API key requerida' }, { status: 400 });
  }

  let data: { accessToken: string };
  try {
    const upstream = await fetch(`${PLATFORM_URL}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey: apiKey.trim() }),
    });

    if (!upstream.ok) {
      const body = await upstream.json().catch(() => ({}));
      const message: string =
        upstream.status === 401
          ? 'API key inválida. Verifica las credenciales.'
          : (body as { message?: string }).message ?? 'Error al autenticar';
      return NextResponse.json({ message }, { status: upstream.status });
    }

    data = await upstream.json() as { accessToken: string };
  } catch {
    return NextResponse.json(
      { message: 'No se pudo conectar con el servidor. Intenta de nuevo.' },
      { status: 503 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(COOKIE_NAME, data.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  });
  return response;
}
