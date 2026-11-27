import type { Metadata } from 'next';
import { getSettings } from '@/lib/settings';
import { razorpayTestMode } from '@/lib/env';
import { CheckoutFlow } from '@/components/CheckoutFlow';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export default async function CheckoutPage() {
  const s = await getSettings();
  return <main className="wrap ck-wrap"><CheckoutFlow start="details" whatsapp={s.business.whatsapp} bizName={s.business.name} testMode={razorpayTestMode()} /></main>;
}
