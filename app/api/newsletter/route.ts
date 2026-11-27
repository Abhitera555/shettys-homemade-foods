import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { emailOk } from '@/lib/format';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
export const POST = handle(async (req) => {
  const b = await body(req);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 160);
  if (!emailOk(email)) return fail('Enter a valid email address, like name@example.com.', 422);
  if (await limited('nl:' + (await clientIp()), 5, 3600)) return fail('Too many attempts. Please try again later.', 429);
  await db().from('newsletter_subscribers').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });
  return ok({ ok: true });
});
