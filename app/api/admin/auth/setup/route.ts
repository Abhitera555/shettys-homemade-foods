import { authClient } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { emailOk } from '@/lib/format';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
/**
 * Creates the first admin. Only works while there are no admins, and only with the one-time
 * setup code stored in the ADMIN_SETUP_CODE environment variable. Afterwards this route does nothing.
 */
export const POST = handle(async (req) => {
  if (await limited('setup:' + (await clientIp()), 6, 900)) return fail('Too many attempts. Please wait 15 minutes.', 429);
  const { count } = await db().from('admin_users').select('user_id', { count: 'exact', head: true });
  if ((count || 0) > 0) return fail('Setup is already complete. Please sign in.', 409);
  const b = await body(req);
  const code = process.env.ADMIN_SETUP_CODE || '';
  if (!code || String(b.code || '').trim() !== code) return fail('That setup code is not right.', 403);
  const email = String(b.email || '').trim().toLowerCase(), password = String(b.password || ''), name = String(b.name || '').trim();
  const fields: Record<string, string> = {};
  if (!name) fields.name = 'Enter your name.';
  if (!emailOk(email)) fields.email = 'Enter a valid email.';
  if (password.length < 10) fields.password = 'Use at least 10 characters.';
  if (Object.keys(fields).length) return fail('Please check the highlighted fields.', 422, { fields });
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
  if (error || !data.user) return fail(error?.message || 'Couldn’t create the account.', 400);
  await db().from('admin_users').insert({ user_id: data.user.id, email, name, role: 'super_admin' });
  const sb = await authClient();
  await sb.auth.signInWithPassword({ email, password });
  return ok({ ok: true });
});
