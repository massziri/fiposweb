import { NextResponse } from 'next/server';

export function middleware(req) {
  if (!req.cookies.get('fiposweb_session')?.value) {
    const path = req.nextUrl.pathname;
    const url = req.nextUrl.clone();
    url.pathname = path === '/comptabilite' || path.startsWith('/comptabilite/')
      ? '/comptabilite/login'
      : '/caisse/login';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/caisse', '/comptabilite', '/cuisine'] };
