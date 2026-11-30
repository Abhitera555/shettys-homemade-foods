import 'server-only';
import type { Settings } from './settings';
import { env } from './env';

export const MISSING = '[to be added]';

/** Values that policy pages can use as {{token}}, always taken from the live settings. */
export function tokens(s: Settings): Record<string, string> {
  const b = s.business, sh = s.shipping;
  const legal = b.legal_name || '';
  return {
    name: b.name,
    legal_name: legal || MISSING,
    trading_as: legal && legal !== b.name ? `${legal}, trading as ${b.name}` : b.name,
    address: b.address || MISSING,
    email: b.email || MISSING,
    phone: b.phone || MISSING,
    whatsapp: b.whatsapp ? '+' + String(b.whatsapp).replace(/^(\d{2})(\d{5})(\d{5})$/, '$1 $2 $3') : MISSING,
    hours: b.hours || 'Monday to Saturday, 10 am to 6 pm',
    fssai: b.fssai || MISSING,
    gst: b.gst || 'Not applicable',
    grievance_name: b.grievance_name || MISSING,
    grievance_designation: b.grievance_designation || 'Grievance Officer',
    grievance_email: b.grievance_email || b.email || MISSING,
    grievance_phone: b.grievance_phone || b.phone || MISSING,
    jurisdiction: b.jurisdiction || 'Mangaluru, Karnataka',
    site: (env.siteUrl || 'https://shettys-homemade-foods.vercel.app').replace(/^https?:\/\//, ''),
    fee: String(Number(sh.fee) || 0),
    free_above: String(Number(sh.free_above) || 0),
    eta: sh.default_eta,
    prep: sh.prep_text,
    cod_max: Number(sh.cod_max) > 0 ? `₹${Number(sh.cod_max)}` : 'any amount',
  };
}

export function fill(text: string, s: Settings) {
  const t = tokens(s);
  let src = String(text || '');
  // Numbers the business adds later: hide any mention until they are filled in.
  if (!s.business.fssai) {
    src = src.replace(/^[-*]\s*[^\n]*\{\{\s*fssai\s*\}\}[^\n]*\n?/gm, '')          // whole list item
             .replace(/FSSAI Lic\. No\.?\s*\{\{\s*fssai\s*\}\}\.?\s*(·\s*)?/g, ''); // inline mention
  }
  if (!s.business.gst) src = src.replace(/^[-*]\s*[^\n]*\{\{\s*gst\s*\}\}[^\n]*\n?/gm, '');
  return src.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => (k in t ? t[k] : m));
}

/** What still has to be filled in before applying for Razorpay live mode. */
export function readiness(s: Settings) {
  const b = s.business;
  const items: [boolean, string, string][] = [
    [!!b.legal_name, 'Registered business name (as on PAN / GST / FSSAI)', '/admin/settings'],
    [!!b.address, 'Full business address with PIN code', '/admin/settings'],
    [!!b.email, 'Business email address', '/admin/settings'],
    [!!b.phone, 'Customer care phone number', '/admin/settings'],
    [!!b.fssai, 'FSSAI licence or registration number', '/admin/settings'],
    [!!b.grievance_name, 'Grievance officer name', '/admin/settings'],
  ];
  return items;
}
