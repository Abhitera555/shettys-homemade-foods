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
      <p className="hsub">Choose how customers can pay: PhonePe / Google Pay to your own UPI ID, Razorpay (confirms payments automatically), and cash on delivery.</p>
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
      <SettingsForm section="payments" title="PhonePe / Google Pay (direct UPI)"
        sub="Customers pay straight to your UPI ID. Their app opens with the amount and order number already filled in (on a computer they scan a QR code). After paying they enter the 12-digit UPI reference, and the order shows “Payment being checked” until you tap “Payment received” on the order."
        fields={[
          { k: 'upi_enabled', label: 'Offer PhonePe / Google Pay at checkout', type: 'bool', wide: true },
          { k: 'upi_id', label: 'Your UPI ID', type: 'text', placeholder: '9876543210@ybl', hint: 'In PhonePe or Google Pay, tap your profile picture to see it. A business UPI ID (PhonePe Business, Google Pay for Business) works most reliably.' },
          { k: 'upi_name', label: 'Name shown to the customer', type: 'text', placeholder: "Shetty's Homemade Foods", hint: 'Should match the name on the account, so customers trust the payment.' },
          { k: 'razorpay_enabled', label: 'Offer online payment (Razorpay)', type: 'bool', wide: true },
        ]} />
      <p className="note">With direct UPI the website can’t see your bank account, so it can’t confirm payments by itself. Always check that the money arrived before you prepare the order. Payments to a personal UPI ID may sometimes be blocked or limited by the customer’s app; a business UPI ID avoids most of this.</p>
      <p className="muted">Cash on delivery is switched on and off in <a href="/admin/shipping">Shipping & delivery</a>, because it depends on the delivery area.</p>
    </>
  );
}
