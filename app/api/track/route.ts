import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { phone10 } from '@/lib/format';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
/** Order number + phone number → link to the order page. Both must match, so order details stay private. */
export const POST = handle(async (req) => {
  const b = await body(req);
  if (await limited('track:' + (await clientIp()), 20, 600)) return fail('Too many attempts. Please wait a few minutes.', 429);
  const number = String(b.number || '').trim().toUpperCase().replace(/\s/g, '');
  const ph = phone10(b.phone);
  if (!number || ph.length !== 10) return fail('Enter your order number and the mobile number you ordered with.', 422);
  const { data } = await db().from('orders').select('number,token').eq('number', number.startsWith('SHF') ? number : 'SHF' + number).eq('phone', ph).maybeSingle();
  if (!data) return fail('We couldn’t find an order with those details. Check the order number in your confirmation.', 404);
  return ok({ url: `/order/${data.number}?t=${data.token}` });
});
