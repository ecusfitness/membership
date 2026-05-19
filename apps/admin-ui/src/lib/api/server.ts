import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'membership_token';

/** Read the token from the request cookie. Returns NextResponse 401 if missing. */
export function getTokenOrUnauthorized(req: NextRequest): string | NextResponse {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json({ message: 'No autenticado' }, { status: 401 });
  }
  return token;
}

/** Read the token in a Server Component (uses next/headers). */
export function getServerToken(): string | null {
  return cookies().get(COOKIE_NAME)?.value ?? null;
}

interface ForwardOptions {
  token: string;
  method?: string;
  body?: string;
}

/** Proxy a request to an upstream service and return the same response. */
export async function forwardToService(
  url: string,
  { token, method = 'GET', body }: ForwardOptions,
): Promise<NextResponse> {
  try {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body ?? undefined,
    });

    const data = await res.json().catch(() => null);
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { message: 'Error al conectar con el servicio' },
      { status: 503 },
    );
  }
}
