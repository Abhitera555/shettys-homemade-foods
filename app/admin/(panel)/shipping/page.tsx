'use client';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { Resource } from '@/components/admin/Resource';
const R = (n: any) => (n == null ? 'Standard fee' : Number(n) === 0 ? 'Free' : '₹' + Number(n));
export default function Shipping() {
  return (
    <>
      <h1 className="h">Shipping & delivery</h1>
      <p className="hsub">Delivery charges are worked out at checkout from these settings and the customer’s PIN code.</p>
      <SettingsForm section="shipping" title="Standard delivery" fields={[
        { k: 'fee', label: 'Delivery charge (₹)', type: 'money' },
        { k: 'free_above', label: 'Free delivery on orders above (₹)', type: 'money', hint: '0 = never free.' },
        { k: 'default_eta', label: 'Usual delivery time', type: 'text', placeholder: '3–6 working days' },
        { k: 'prep_text', label: 'Preparation time (shown on products)', type: 'text', placeholder: 'Prepared fresh and dispatched within 2–3 days.' },
        { k: 'cod_enabled', label: 'Offer cash on delivery', type: 'bool' },
        { k: 'cod_max', label: 'Cash on delivery only for orders up to (₹)', type: 'money', hint: '0 = no limit.' },
        { k: 'deliver_everywhere', label: 'Deliver to every PIN code in India (untick to deliver only to the PIN codes listed below)', type: 'bool', wide: true },
      ]} />
      <div style={{ marginTop: 18 }}>
        <Resource c={{
          table: 'delivery_rules', title: 'Delivery areas', singular: 'delivery area', sortable: true,
          sub: 'Special rules by PIN code. “575” matches every PIN starting 575; a full 6-digit PIN matches only that one. The longest match wins.',
          defaults: { enabled: true, cod: true },
          cols: [
            { label: 'Area', render: (r) => <span><span className="nm">{r.label}</span><span className="sub">PIN {r.pin_prefix}{r.pin_prefix.length < 6 ? '…' : ''}</span></span> },
            { label: 'Charge', render: (r) => (r.blocked ? <span className="pill out">No delivery</span> : R(r.fee)) },
            { label: 'Time', k: 'eta' },
            { label: 'COD', render: (r) => (r.cod ? 'Yes' : 'No') },
            { label: 'Status', render: (r) => <span className={'pill ' + (r.enabled ? 'ok' : 'out')}>{r.enabled ? 'On' : 'Off'}</span> },
          ],
          fields: [
            { k: 'label', label: 'Name', type: 'text', placeholder: 'e.g. Mangaluru city' },
            { k: 'pin_prefix', label: 'PIN code or start of PIN', type: 'text', placeholder: '575 or 575001' },
            { k: 'fee', label: 'Delivery charge (₹)', type: 'money', hint: 'Empty = standard charge. 0 = free.' },
            { k: 'eta', label: 'Delivery time', type: 'text', placeholder: 'Next day' },
            { k: 'cod', label: 'Cash on delivery available', type: 'bool' },
            { k: 'blocked', label: 'We don’t deliver here', type: 'bool' },
            { k: 'enabled', label: 'Rule is on', type: 'bool' },
          ],
        }} />
      </div>
    </>
  );
}
