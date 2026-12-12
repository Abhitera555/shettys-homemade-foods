export const rupee = (n: number | string | null | undefined) =>
  '₹' + Math.round(Number(n || 0)).toLocaleString('en-IN');
export const rupee2 = (n: number | string | null | undefined) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const slugify = (s: string) =>
  (s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
export const dateIN = (d: string | Date) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
export const dateTimeIN = (d: string | Date) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const phoneOk = (p: string) => /^(\+?91[\s-]?)?[6-9]\d{9}$/.test(String(p || '').replace(/\s/g, ''));
export const phone10 = (p: string) => String(p || '').replace(/\D/g, '').slice(-10);
export const pinOk = (p: string) => /^[1-9]\d{5}$/.test(String(p || '').trim());
export const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());

export const ORDER_STATUSES: [string, string][] = [
  ['order_placed', 'Order placed'],
  ['payment_pending', 'Payment pending'],
  ['payment_confirmed', 'Payment confirmed'],
  ['processing', 'Order processing'],
  ['preparing', 'Preparing'],
  ['ready', 'Ready for dispatch'],
  ['shipped', 'Shipped'],
  ['out_for_delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled'],
  ['refunded', 'Refunded'],
];
export const METHOD_NAME: Record<string, string> = { razorpay: 'Online (Razorpay)', cod: 'Cash on delivery', upi: 'UPI (PhonePe / Google Pay)' };
export const statusName = (s: string) => (ORDER_STATUSES.find((x) => x[0] === s) || [s, s])[1];
export const PAYMENT_STATUS: Record<string, string> = {
  pending: 'Awaiting payment', verifying: 'Payment being checked', paid: 'Paid', failed: 'Payment failed', cod_due: 'Cash on delivery',
  refunded: 'Refunded', partially_refunded: 'Partly refunded',
};
