'use client';
import { useEffect, useState } from 'react';
import { api } from '@/components/admin/ui';
import { SettingsForm } from '@/components/admin/SettingsForm';

export default function Payments() {
  const [info, setInfo] = useState<any>(null);
  useEffect(() => { api('/api/admin/settings').then(setInfo); }, []);
  const rz = info?.razorpay;
  return (
    <>
      <h1 className="h">Payments</h1>
      <p className="hsub">Online payments go through Razorpay (UPI, cards, net banking, wallets). Card details never touch this website.</p>
      <section className="card"><h2>Razorpay connection</h2>
        {!info ? <p className="loading">Loading…</p> : rz.configured ? (
          <dl className="kv">
            <dt>Status</dt><dd>{rz.test ? <span className="pill low">Connected · test mode</span> : <span className="pill ok">Connected · live</span>}</dd>
            <dt>Key</dt><dd>{rz.keyHint}</dd>
            <dt>Webhook</dt><dd>{rz.webhook ? <span className="pill ok">Secret set</span> : <span className="pill out">Not set</span>} <span className="muted">URL: {(info.siteUrl || location.origin) + '/api/payments/webhook'}</span></dd>
          </dl>
        ) : <p className="note">Not connected. Your developer adds the Razorpay keys in Vercel (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET). Until then customers can pay cash on delivery or order on WhatsApp.</p>}
        <p className="muted" style={{ marginTop: 10 }}>Keys are kept in the hosting settings, not in this panel, so they can’t leak from here. To go live: complete Razorpay KYC, create live keys, and replace the test keys in Vercel.</p>
      </section>
      <SettingsForm section="payments" title="At checkout" fields={[{ k: 'razorpay_enabled', label: 'Offer online payment (Razorpay)', type: 'bool', wide: true }]} />
      <p className="muted">Cash on delivery is switched on and off in <a href="/admin/shipping">Shipping & delivery</a>, because it depends on the delivery area.</p>
    </>
  );
}
