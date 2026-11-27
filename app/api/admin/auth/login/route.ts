import { authClient } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
export const POST = handle(async (req) => {
  const b = await body(req);
  const ip = await clientIp();
  if (await limited('login:' + ip, 8, 900)) return fail('Too many sign-in attempts. Please wait 15 minutes and try again.', 429);
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '');
  if (!email || !password) return fail('Enter your email and password.', 422);
  const sb = await authClient();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) return fail('That email or password is not right.', 401);
  const { data: a } = await db().from('admin_users').select('user_id').eq('user_id', data.user.id).maybeSingle();
  if (!a) { await sb.auth.signOut(); return fail('This account doesn’t have admin access.', 403); }
  return ok({ ok: true });
});
