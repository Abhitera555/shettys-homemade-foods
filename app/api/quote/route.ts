import { quote } from '@/lib/pricing';
import { ok, body, handle } from '@/lib/http';
import { getSettings } from '@/lib/settings';
import { razorpayConfigured } from '@/lib/env';
import { upiReady } from '@/lib/upi';

export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  const b = await body(req);
  const q = await quote(Array.isArray(b.items) ? b.items.slice(0, 50) : [], { coupon: b.coupon, pin: b.pin });
  const s = await getSettings();
  return ok({ ...q, online: razorpayConfigured() && s.payments.razorpay_enabled, online_planned: !!s.payments.razorpay_enabled, upi: upiReady(s) });
});
