'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Links = { any: string; phonepe: string; gpay_android: string; gpay_ios: string; paytm: string };

/** Pay the shop's UPI ID in PhonePe / Google Pay with the amount filled in, then send the UPI reference. */
export function UpiPay({ number, token, total, upiId, payee, links, qr, submitted }: {
  number: string; token: string; total: string; upiId: string; payee: string; links: Links; qr: string; submitted?: string | null;
}) {
  const router = useRouter();
  const [ios, setIos] = useState(false);
  const [phone, setPhone] = useState(true);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ref, setRef] = useState(submitted || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    setIos(/iPhone|iPad|iPod/i.test(ua));
    setPhone(/Android|iPhone|iPad|iPod|Mobile/i.test(ua));
  }, []);

  const open = (href: string) => { setOpened(true); window.location.href = href; };
  const copy = async () => { try { await navigator.clipboard.writeText(upiId); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } };

  return (
    <div className="upi">
      <p className="upi-amt"><span>Amount to pay</span><b>{total}</b></p>
      <p className="upi-to">to <b>{payee}</b> · <span className="upi-id">{upiId}</span> <button type="button" className="link inl" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button></p>

      {phone ? (
        <div className="upi-apps">
          <button type="button" className="btn upi-pp" onClick={() => open(links.phonepe)}>Pay with PhonePe</button>
          <button type="button" className="btn upi-gp" onClick={() => open(ios ? links.gpay_ios : links.gpay_android)}>Pay with Google Pay</button>
          <button type="button" className="btn ghost" onClick={() => open(links.any)}>Other UPI app</button>
          <p className="upi-note">The app opens with the amount and order number filled in. Just check it and enter your UPI PIN.</p>
        </div>
      ) : (
        <div className="upi-qr">
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="upi-note">Scan this with PhonePe, Google Pay or any UPI app on your phone. The amount is filled in for you.</p>
        </div>
      )}

      <form className="upi-done" noValidate onSubmit={async (e) => {
        e.preventDefault(); setErr('');
        const v = ref.replace(/\s/g, '');
        if (!/^\d{12}$/.test(v)) { setErr('The UPI reference number has 12 digits. You’ll find it on the payment success screen or in your app’s history.'); return; }
        setBusy(true);
        const r = await fetch('/api/payments/upi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number, token, ref: v }) }).then((x) => x.json()).catch(() => null);
        setBusy(false);
        if (!r || r.error) { setErr(r?.fields?.ref || r?.error || 'Couldn’t send it. Check your connection and try again.'); return; }
        router.refresh();
      }}>
        <h2>{opened ? 'Paid? Tell us the reference number' : 'After paying'}</h2>
        <label htmlFor="utr">UPI reference number (UTR), 12 digits</label>
        <input id="utr" inputMode="numeric" autoComplete="off" maxLength={14} placeholder="e.g. 412345678901" value={ref}
          onChange={(e) => setRef(e.target.value.replace(/[^\d ]/g, ''))} aria-invalid={err ? true : undefined} aria-describedby={err ? 'utr-err' : undefined} />
        {err && <p className="ferr" id="utr-err" role="alert">{err}</p>}
        <button className="btn primary big" type="submit" disabled={busy}>{busy ? 'Sending…' : 'I’ve paid'}</button>
        <p className="upi-note">We check every payment in our account before preparing your order, and confirm on WhatsApp.</p>
      </form>
    </div>
  );
}
