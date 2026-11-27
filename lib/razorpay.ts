import 'server-only';
import crypto from 'crypto';
import { env } from './env';

const API = 'https://api.razorpay.com/v1';
const auth = () => 'Basic ' + Buffer.from(`${env.razorpayKeyId}:${env.razorpaySecret}`).toString('base64');

async function call(path: string, method = 'GET', body?: any) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: auth(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.description || `Razorpay error ${res.status}`);
  return json;
}

export const createRzpOrder = (amountPaise: number, receipt: string, notes: Record<string, string>) =>
  call('/orders', 'POST', { amount: amountPaise, currency: 'INR', receipt, notes, payment_capture: 1 });
export const fetchRzpPayment = (id: string) => call(`/payments/${encodeURIComponent(id)}`);
export const fetchRzpOrderPayments = (orderId: string) => call(`/orders/${encodeURIComponent(orderId)}/payments`);
export const refundRzpPayment = (paymentId: string, amountPaise: number, notes: Record<string, string>) =>
  call(`/payments/${encodeURIComponent(paymentId)}/refund`, 'POST', { amount: amountPaise, speed: 'normal', notes });

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a || ''), y = Buffer.from(b || '');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
/** Checks the signature Razorpay Checkout returns after payment. */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const expected = crypto.createHmac('sha256', env.razorpaySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature);
}
/** Checks the X-Razorpay-Signature header on webhooks. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  if (!env.razorpayWebhookSecret) return false;
  const expected = crypto.createHmac('sha256', env.razorpayWebhookSecret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}
