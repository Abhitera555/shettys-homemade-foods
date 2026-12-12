/** Direct UPI payments (PhonePe, Google Pay, any UPI app) to the shop's own UPI ID. */
import type { Settings } from './settings';

/** UPI IDs look like name@bank, e.g. 9876543210@ybl or shettys@okaxis. */
export const upiIdOk = (v: string) => /^[a-z0-9.\-_]{2,256}@[a-z][a-z0-9]{1,63}$/i.test(String(v || '').trim());

export function upiReady(s: Settings) {
  return !!(s.payments.upi_enabled && upiIdOk(s.payments.upi_id));
}

/** The 12-digit UPI reference number (UTR) shown in the app after paying. */
export const utrOk = (v: string) => /^\d{12}$/.test(String(v || '').replace(/\s/g, ''));

/**
 * Payment links with the amount and order number filled in. Opening one on a phone starts the UPI app
 * with everything pre-filled; the customer only enters their UPI PIN.
 */
export function upiLinks(s: Settings, o: { number: string; total: number }) {
  // pa is a plain UPI ID (letters, digits, . - _ @) and is left unencoded: some apps reject %40.
  // No "tr" (merchant transaction id): with a personal UPI ID some apps refuse links that carry one.
  const enc = (v: string) => encodeURIComponent(v);
  const q = [
    `pa=${s.payments.upi_id.trim().toLowerCase()}`,
    `pn=${enc((s.payments.upi_name || s.business.name || 'Shop').slice(0, 50))}`,
    `am=${Number(o.total).toFixed(2)}`,
    'cu=INR',
    `tn=${enc(`Order ${o.number}`.slice(0, 50))}`,
  ].join('&');
  return {
    any: `upi://pay?${q}`,
    phonepe: `phonepe://pay?${q}`,
    gpay_android: `tez://upi/pay?${q}`,
    gpay_ios: `gpay://upi/pay?${q}`,
    paytm: `paytmmp://pay?${q}`,
  };
}
