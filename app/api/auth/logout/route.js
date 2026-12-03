import { NextResponse } from 'next/server';
import { sessionCookie } from '../../../../lib/operations';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(sessionCookie);
  return res;
}
