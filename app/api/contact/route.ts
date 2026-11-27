import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { emailOk, phoneOk, phone10 } from '@/lib/format';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
export const POST = handle(async (req) => {
  const b = await body(req);
  if (b.website) return ok({ ok: true }); // honeypot
  const f = { name: String(b.name || '').trim().slice(0, 120), phone: String(b.phone || '').trim(), email: String(b.email || '').trim().slice(0, 160), subject: String(b.subject || '').trim().slice(0, 160), message: String(b.message || '').trim().slice(0, 3000) };
  const fields: Record<string, string> = {};
  if (!f.name) fields.name = 'Enter your name.';
  if (!phoneOk(f.phone)) fields.phone = 'Enter a 10-digit mobile number.';
  if (f.email && !emailOk(f.email)) fields.email = 'Enter a valid email or leave it empty.';
  if (f.message.length < 5) fields.message = 'Write a short message.';
  if (Object.keys(fields).length) return fail('Please check the highlighted fields.', 422, { fields });
  if (await limited('contact:' + (await clientIp()), 5, 3600)) return fail('Too many messages. Please try again later or message us on WhatsApp.', 429);
  await db().from('enquiries').insert({ ...f, phone: phone10(f.phone), email: f.email || null, subject: f.subject || null });
  return ok({ ok: true });
});
