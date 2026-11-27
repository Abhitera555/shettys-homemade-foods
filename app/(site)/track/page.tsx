import type { Metadata } from 'next';
import { TrackForm } from '@/components/Forms';
export const metadata: Metadata = { title: 'Track your order' };
export default function Track() {
  return (
    <main className="wrap narrow">
      <h1 className="ph1">Track your order</h1>
      <p className="psub">Enter the order number from your confirmation (it starts with SHF) and the mobile number you ordered with.</p>
      <TrackForm />
    </main>
  );
}
