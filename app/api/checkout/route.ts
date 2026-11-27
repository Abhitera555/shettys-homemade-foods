import { createOrder, CheckoutError } from '@/lib/orders';
import { ok, body, handle, fail } from '@/lib/http';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';

export const POST = handle(async (req) => {
  if (await limited('checkout:' + (await clientIp()), 15, 600)) return fail('Too many attempts. Please wait a few minutes and try again.', 429);
  const b = await body(req);
  try {
    return ok(await createOrder({
      items: Array.isArray(b.items) ? b.items.slice(0, 50) : [],
      coupon: b.coupon, method: b.method, idem_key: b.idem_key, customer: b.customer || {},
    }));
  } catch (e: any) {
    if (e instanceof CheckoutError) return fail(e.message, e.status, e.extra);
    throw e;
  }
});
