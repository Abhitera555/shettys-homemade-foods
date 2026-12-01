import { adminApi, hashPassword, startSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';
/** Change your own password. Signs out your other devices. */
export const POST = handle(async (req) => {
  const a = await adminApi(); if (a instanceof Response) return a;
  const b = await body(req);
  const password = String(b.password || '');
  if (password.length < 10) return fail('Use at least 10 characters.', 422, { fields: { password: 'Use at least 10 characters.' } });
  const { data, error } = await db().from('admin_users').select('session_version').eq('user_id', a.user_id).single();
  if (error) return fail(error.message);
  const v = Number(data.session_version) + 1;
  await db().from('admin_users').update({ password_hash: await hashPassword(password), session_version: v }).eq('user_id', a.user_id);
  await startSession(a.user_id, v);
  return ok({ ok: true });
});
