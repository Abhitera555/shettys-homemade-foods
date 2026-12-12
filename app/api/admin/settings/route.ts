import { adminApi } from '@/lib/auth';
import { ok, fail, body, handle } from '@/lib/http';
import { getSettings, saveSettingsSection, DEFAULT_SETTINGS } from '@/lib/settings';
import { env, razorpayConfigured, razorpayTestMode } from '@/lib/env';
import { upiIdOk } from '@/lib/upi';

export const dynamic = 'force-dynamic';
const AREA: Record<string, string> = { popup: 'home', home: 'home', shipping: 'shipping', payments: 'settings', business: 'settings', seo: 'settings', footer: 'settings' };

export const GET = handle(async () => {
  const a = await adminApi(); if (a instanceof Response) return a;
  const s = await getSettings();
  return ok({ settings: s, razorpay: { configured: razorpayConfigured(), test: razorpayTestMode(), keyHint: env.razorpayKeyId ? env.razorpayKeyId.slice(0, 12) + '…' : '', webhook: !!env.razorpayWebhookSecret }, siteUrl: env.siteUrl });
});

export const PUT = handle(async (req) => {
  const b = await body(req);
  const section = String(b.section || '');
  if (!AREA[section]) return fail('Unknown settings section.');
  const a = await adminApi(AREA[section]); if (a instanceof Response) return a;
  const v = b.value;
  if (!v || typeof v !== 'object') return fail('Nothing to save.');
  // keep only known keys, with the same kind of value as the defaults
  const def: any = (DEFAULT_SETTINGS as any)[section];
  const out: any = {};
  for (const k of Object.keys(def)) {
    if (!(k in v)) continue;
    const d = def[k], x = v[k];
    if (typeof d === 'number') { const n = Number(x); if (!Number.isFinite(n) || n < 0) return fail(`Check the value for “${k}”.`, 422); out[k] = n; }
    else if (typeof d === 'boolean') out[k] = !!x;
    else if (typeof d === 'string') out[k] = String(x ?? '').slice(0, 5000);
    else if (Array.isArray(d)) out[k] = Array.isArray(x) ? x.slice(0, 40) : d;
    else out[k] = x;
  }
  if (section === 'business' && out.whatsapp) out.whatsapp = String(out.whatsapp).replace(/\D/g, '');
  if (section === 'business' && out.whatsapp && out.whatsapp.length === 10) out.whatsapp = '91' + out.whatsapp;
  if (section === 'payments') {
    out.upi_id = String(out.upi_id ?? '').trim().toLowerCase();
    out.upi_name = String(out.upi_name ?? '').trim().slice(0, 50);
    if (out.upi_id && !upiIdOk(out.upi_id)) return fail('Check the UPI ID. It looks like 9876543210@ybl or shettys@okaxis.', 422, { fields: { upi_id: 'Enter a UPI ID like 9876543210@ybl.' } });
    if (out.upi_enabled && !out.upi_id) return fail('Enter your UPI ID before switching on PhonePe / Google Pay.', 422, { fields: { upi_id: 'Enter your UPI ID.' } });
  }
  if (section === 'popup') {
    out.delay = Math.min(30, Math.max(0, Math.round(Number(out.delay) || 0)));
    out.where = out.where === 'all' ? 'all' : 'home';
    const href = String(out.cta_href || '').trim();
    if (href && !/^(\/[^\s]*|https?:\/\/[^\s]+)$/.test(href)) return fail('The button link must start with / (a page on this site) or https://', 422);
    if (out.enabled && !out.video) return fail('Upload a video before switching the popup on.', 422);
  }
  const cur: any = (await getSettings() as any)[section];
  await saveSettingsSection(section as any, { ...cur, ...out });
  return ok({ ok: true });
});
