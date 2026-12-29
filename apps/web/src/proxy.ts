import { NextResponse, type NextRequest } from 'next/server';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

export const config = { matcher: ['/', '/api/:path*'] };

export function proxy(request: NextRequest) {
  return request.nextUrl.pathname === '/' ? toPreferredLanguage(request) : toApi(request);
}

function toPreferredLanguage(request: NextRequest) {
  const preferred = request.headers.get('accept-language') ?? '';
  const language = preferred.toLowerCase().startsWith('de') ? 'de' : 'en';
  return NextResponse.redirect(new URL(`/${language}`, request.url));
}

/** The API limits conversations per visitor, but on its own it only sees this server. */
function toApi(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set('x-visitor-address', request.headers.get('x-forwarded-for')?.split(',')[0] ?? '');
  headers.set('x-website-key', process.env.WEBSITE_KEY ?? '');

  const { pathname, search } = request.nextUrl;
  const target = new URL(pathname.replace(/^\/api/, '') + search, apiUrl);
  return NextResponse.rewrite(target, { request: { headers } });
}
