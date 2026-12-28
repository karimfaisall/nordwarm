import { NextResponse, type NextRequest } from 'next/server';

/** Sends visitors from `/` to the page in their browser's language. */
export function proxy(request: NextRequest) {
  const preferred = request.headers.get('accept-language') ?? '';
  const language = preferred.toLowerCase().startsWith('de') ? 'de' : 'en';
  return NextResponse.redirect(new URL(`/${language}`, request.url));
}

export const config = { matcher: '/' };
