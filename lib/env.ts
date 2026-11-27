export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpaySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, ''),
};

/** True once the Supabase keys are set in Vercel. Until then the site shows a setup notice. */
export function dbConfigured() {
  return !!(env.supabaseUrl && env.supabaseAnon && env.supabaseService);
}
/** True once Razorpay keys are set. Without them online payment is hidden and only COD/WhatsApp show. */
export function razorpayConfigured() {
  return !!(env.razorpayKeyId && env.razorpaySecret);
}
export const razorpayTestMode = () => env.razorpayKeyId.startsWith('rzp_test_');
