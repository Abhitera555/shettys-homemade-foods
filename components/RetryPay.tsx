'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function RetryPay({ number, token, bizName, total }: { number: string; token: string; bizName: string; total: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  async function go() {
    setBusy(true); setErr('');
    const r = await fetch('/api/payments/retry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number, token }) }).then((x) => x.json()).catch(() => ({ error: 'Couldn’t reach the shop.' }));
    if (r.error) { setBusy(false); setErr(r.error); return; }
    await new Promise<void>((res) => { if ((window as any).Razorpay) return res(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => res(); s.onerror = () => res(); document.body.appendChild(s); });
    const RZ = (window as any).Razorpay;
    if (!RZ) { setBusy(false); setErr('The payment window couldn’t load. Try again.'); return; }
    new RZ({
      key: r.key, amount: r.amount, currency: 'INR', name: bizName, description: `Order ${number}`, order_id: r.order_id,
      prefill: { name: r.name, email: r.email, contact: '+91' + r.phone }, theme: { color: '#A84E16' },
      handler: async (resp: any) => {
        const v = await fetch('/api/payments/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) }).then((x) => x.json()).catch(() => null);
        setBusy(false); if (v?.number) router.refresh(); else setErr(v?.error || 'We couldn’t confirm the payment yet. It will update automatically.');
      },
      modal: { ondismiss: () => setBusy(false) },
    }).open();
  }
  return (
    <div className="retry">
      <button type="button" className="btn primary big" onClick={go} disabled={busy}>{busy ? 'Opening payment…' : `Complete payment · ${total}`}</button>
      {err && <p className="ferr" role="alert">{err}</p>}
    </div>
  );
}
