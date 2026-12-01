export const env = {
  databaseUrl: process.env.DATABASE_URL || '',
  sessionSecret: process.env.SESSION_SECRET || '',
  blobToken: process.env.BLOB_READ_WRITE_TOKEN || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpaySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, ''),
};

/** True once DATABASE_URL (Neon) and SESSION_SECRET are set in Vercel. Until then the site shows a setup notice. */
export function dbConfigured() {
  return !!(env.databaseUrl && env.sessionSecret);
}
/** True once Razorpay keys are set. Without them online payment is hidden and only COD/WhatsApp show. */
export function razorpayConfigured() {
  return !!(env.razorpayKeyId && env.razorpaySecret);
}
export const razorpayTestMode = () => env.razorpayKeyId.startsWith('rzp_test_');
