import { db } from '@/lib/db';
import { logEvent } from '@/lib/orders';
import { utrOk } from '@/lib/upi';
import { ok, fail, body, handle } from '@/lib/http';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';

/** The customer has paid in their UPI app and sends the 12-digit UPI reference. The shop then confirms it in the admin. */
export const POST = handle(async (req) => {
  if (await limited('upi:' + (await clientIp()), 10, 600)) return fail('Too many attempts. Please wait a few minutes.', 429);
  const b = await body(req);
  const ref = String(b.ref || '').replace(/\s/g, '');
  if (!utrOk(ref)) return fail('Enter the 12-digit UPI reference number from your payment app.', 422, { fields: { ref: 'The UPI reference number has 12 digits.' } });
  const sb = db();
  const { data: o } = await sb.from('orders').select('id,token,payment_method,payment_status,status').eq('number', String(b.number || '')).maybeSingle();
  if (!o || o.token !== String(b.token || '')) return fail('Order not found.', 404);
  if (o.payment_method !== 'upi') return fail('This order isn’t paid by UPI.', 409);
  if (o.status === 'cancelled') return fail('This order was cancelled. Please message us on WhatsApp.', 409);
  if (o.payment_status === 'paid') return ok({ ok: true, status: 'paid' });
  const { data: other } = await sb.from('orders').select('id').eq('upi_ref', ref).maybeSingle();
  if (other && other.id !== o.id) return fail('This UPI reference is already used on another order. Please check the number.', 409, { fields: { ref: 'Already used on another order.' } });
  const { error } = await sb.from('orders').update({ upi_ref: ref, upi_submitted_at: new Date().toISOString(), payment_status: 'verifying', updated_at: new Date().toISOString() })
    .eq('id', o.id).in('payment_status', ['pending', 'verifying', 'failed']);
  if (error) return fail('Couldn’t save the reference. Please try again.');
  await logEvent(o.id, null, `Customer says they paid by UPI. Reference ${ref}. Check it in the PhonePe / Google Pay business app, then mark the payment as received.`, 'customer');
  return ok({ ok: true, status: 'verifying' });
});
