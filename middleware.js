import { NextResponse } from 'next/server';

export function middleware(req) {
  if (!req.cookies.get('fiposweb_session')?.value) {
    const url = req.nextUrl.clone();
    url.pathname = '/caisse/login';
    url.searchParams.set('next', req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/caisse', '/comptabilite', '/cuisine'] };
