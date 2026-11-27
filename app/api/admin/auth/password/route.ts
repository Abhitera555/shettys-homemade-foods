import { authClient, adminApi } from '@/lib/auth';
import { ok, fail, body, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';
export const POST = handle(async (req) => {
  const a = await adminApi(); if (a instanceof Response) return a;
  const b = await body(req);
  const password = String(b.password || '');
  if (password.length < 10) return fail('Use at least 10 characters.', 422, { fields: { password: 'Use at least 10 characters.' } });
  const sb = await authClient();
  const { error } = await sb.auth.updateUser({ password });
  if (error) return fail(error.message);
  return ok({ ok: true });
});
