import { NextResponse } from 'next/server';
import { evaluateProxyHeaders } from '@commandatlas/shared/security.js';
import { AUTH_COOKIE_NAME, isRouteProtected, resolveAuthMode } from '@commandatlas/shared/auth.js';

const AUTH_MODE = resolveAuthMode(process.env.AUTH_MODE ?? process.env.NEXT_PUBLIC_AUTH_MODE);

const SPOOFABLE_PROXY_HEADERS = [
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'x-host',
  'forwarded',
  'true-client-ip',
  'cf-connecting-ip',
];

export function middleware(request) {
  if (process.env.NODE_ENV !== 'development' && request.nextUrl.pathname.startsWith('/dev/')) {
    return new NextResponse(null, { status: 404 });
  }

  const trustProxy = process.env.TRUST_PROXY === 'true';

  const check = evaluateProxyHeaders((name) => request.headers.get(name), { trustProxy });
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  const pathname = request.nextUrl.pathname;
  if (AUTH_MODE === 'required' && isRouteProtected(pathname, AUTH_MODE)) {
    const hasSessionCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value === '1';
    if (!hasSessionCookie) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const requestHeaders = new Headers(request.headers);
  if (!trustProxy) {
    for (const headerName of SPOOFABLE_PROXY_HEADERS) {
      requestHeaders.delete(headerName);
    }
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (request.nextUrl.pathname.startsWith('/api/')) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Vary', 'Authorization');
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
