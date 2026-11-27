import { authClient } from '@/lib/auth';
import { ok, body, handle, fail } from '@/lib/http';
import { env } from '@/lib/env';
import { limited, clientIp } from '@/lib/rate';
export const dynamic = 'force-dynamic';
export const POST = handle(async (req) => {
  if (await limited('forgot:' + (await clientIp()), 4, 3600)) return fail('Too many requests. Please try again later.', 429);
  const b = await body(req);
  const email = String(b.email || '').trim().toLowerCase();
  const origin = env.siteUrl || new URL(req.url).origin;
  if (email) { const sb = await authClient(); await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/api/admin/auth/callback?next=/admin/profile?reset=1` }); }
  return ok({ ok: true }); // same answer either way, so emails can't be probed
});
