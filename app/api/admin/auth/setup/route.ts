import { db } from '@/lib/db';
import { hashPassword, startSession } from '@/lib/auth';
import { ok, fail, body, handle } from '@/lib/http';
import { emailOk } from '@/lib/format';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
/**
 * Needs the setup code stored in the ADMIN_SETUP_CODE environment variable.
 * - No admins yet: creates the owner account.
 * - Admins exist: resets the password of the admin with that email (the "forgot password" route).
 */
export const POST = handle(async (req) => {
  if (await limited('setup:' + (await clientIp()), 6, 900)) return fail('Too many attempts. Please wait 15 minutes.', 429);
  const b = await body(req);
  const code = process.env.ADMIN_SETUP_CODE || '';
  if (!code || String(b.code || '').trim() !== code) return fail('That setup code is not right.', 403, { fields: { code: 'That setup code is not right.' } });
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || ''), name = String(b.name || '').trim();
  const { count } = await db().from('admin_users').select('user_id', { count: 'exact', head: true });
  const first = !count;
  const fields: Record<string, string> = {};
  if (first && !name) fields.name = 'Enter your name.';
  if (!emailOk(email)) fields.email = 'Enter a valid email.';
  if (password.length < 10) fields.password = 'Use at least 10 characters.';
  if (Object.keys(fields).length) return fail('Please check the highlighted fields.', 422, { fields });
  const password_hash = await hashPassword(password);
  if (first) {
    const { data, error } = await db().from('admin_users').insert({ email, name, role: 'super_admin', password_hash }).select('user_id,session_version').single();
    if (error) return fail('Couldn’t create the account.');
    await startSession(data.user_id, Number(data.session_version));
    return ok({ ok: true });
  }
  const { data: a } = await db().from('admin_users').select('user_id,session_version').eq('email', email).maybeSingle();
  if (!a) return fail('No admin uses that email.', 404, { fields: { email: 'No admin uses that email.' } });
  const v = Number(a.session_version) + 1;
  await db().from('admin_users').update({ password_hash, session_version: v }).eq('user_id', a.user_id);
  await startSession(a.user_id, v);
  return ok({ ok: true });
});
