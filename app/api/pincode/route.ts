import { ok, fail, handle } from '@/lib/http';
export const dynamic = 'force-dynamic';

const cache = new Map<string, any>();
const title = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/** Looks up the city (district) and state for an Indian PIN code using India Post data. */
export const GET = handle(async (req) => {
  const pin = new URL(req.url).searchParams.get('pin') || '';
  if (!/^[1-9]\d{5}$/.test(pin)) return fail('PIN code has 6 digits.', 422);
  if (cache.has(pin)) return ok(cache.get(pin));
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: ctl.signal, cache: 'no-store' });
    const j = await r.json();
    const po = j?.[0]?.Status === 'Success' ? j[0].PostOffice || [] : [];
    if (!po.length) { const v = { ok: false, notFound: true }; cache.set(pin, v); return ok(v); }
    const v = { ok: true, city: title(po[0].District || po[0].Block || ''), state: title(po[0].State || ''), areas: [...new Set(po.map((p: any) => p.Name))].slice(0, 20) };
    cache.set(pin, v);
    return ok(v);
  } catch {
    return ok({ ok: false, notFound: false }); // lookup service slow or down: the customer types city/state
  } finally { clearTimeout(t); }
});
