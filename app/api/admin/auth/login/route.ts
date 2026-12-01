import { db } from '@/lib/db';
import { checkPassword, startSession } from '@/lib/auth';
import { ok, fail, body, handle } from '@/lib/http';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
export const POST = handle(async (req) => {
  const b = await body(req);
  const ip = await clientIp();
  if (await limited('login:' + ip, 8, 900)) return fail('Too many sign-in attempts. Please wait 15 minutes and try again.', 429);
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || '');
  if (!email || !password) return fail('Enter your email and password.', 422);
  const { data: a } = await db().from('admin_users').select('user_id,password_hash,session_version').eq('email', email).maybeSingle();
  if (!a || !(await checkPassword(password, a.password_hash))) return fail('That email or password is not right.', 401);
  await startSession(a.user_id, Number(a.session_version));
  return ok({ ok: true });
});
