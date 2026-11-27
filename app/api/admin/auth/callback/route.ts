import { NextResponse } from 'next/server';
import { authClient } from '@/lib/auth';
export const dynamic = 'force-dynamic';
/** Landing point for the password-reset email link. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const next = u.searchParams.get('next') || '/admin';
  if (code) { const sb = await authClient(); await sb.auth.exchangeCodeForSession(code); }
  return NextResponse.redirect(new URL(next.startsWith('/admin') ? next : '/admin', u.origin));
}
