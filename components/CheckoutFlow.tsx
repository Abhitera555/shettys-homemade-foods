'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from './CartProvider';
import { waHref } from '@/lib/wa';

declare global { interface Window { Razorpay?: any } }

const R = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
type Step = 'cart' | 'details' | 'pay';
type Q = any;

const FIELDS: [string, string, string, string, boolean, boolean][] = [
  // key, label, type, autocomplete, required, wide
  ['name', 'Full name', 'text', 'name', true, false],
  ['phone', 'Mobile number', 'tel', 'tel', true, false],
  ['email', 'Email (for your receipt, optional)', 'email', 'email', false, true],
  ['house', 'House / flat / apartment', 'text', 'address-line1', true, true],
  ['street', 'Street and area', 'text', 'address-line2', true, true],
  ['landmark', 'Landmark (optional)', 'text', 'off', false, true],
  ['pin', 'PIN code', 'text', 'postal-code', true, true],
  ['city', 'City / district', 'text', 'address-level2', true, false],
  ['state', 'State', 'text', 'address-level1', true, false],
  ['instructions', 'Delivery instructions (optional)', 'text', 'off', false, true],
];

function validate(f: any) {
  const e: Record<string, string> = {};
  const MSG: Record<string, string> = { name: 'Enter your full name.', phone: 'Enter your mobile number.', house: 'Enter your house or flat number.', street: 'Enter your street and area.', pin: 'Enter your 6-digit PIN code.', city: 'Enter your city or district.', state: 'Enter your state.' };
  FIELDS.forEach(([k, , , , req]) => { if (req && !String(f[k] || '').trim()) e[k] = MSG[k] || 'This is required.'; });
  if (f.phone && !/^(\+?91[\s-]?)?[6-9]\d{9}$/.test(String(f.phone).replace(/\s/g, ''))) e.phone = 'Enter a 10-digit Indian mobile number.';
  if (f.pin && !/^[1-9]\d{5}$/.test(String(f.pin).trim())) e.pin = 'PIN code has 6 digits.';
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.email).trim())) e.email = 'Enter a valid email, like name@example.com.';
  return e;
}

function loadScript(src: string) {
  return new Promise<boolean>((res) => {
    if (document.querySelector(`script[src="${src}"]`) && window.Razorpay) return res(true);
    const s = document.createElement('script'); s.src = src; s.onload = () => res(true); s.onerror = () => res(false); document.body.appendChild(s);
  });
}
const uid = () => (crypto as any).randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);

export function CheckoutFlow({ start, whatsapp, bizName, testMode }: { start: Step; whatsapp: string; bizName: string; testMode: boolean }) {
  const cart = useCart();
  const router = useRouter();
  const [step, setStep] = useState<Step>(start);
  const [q, setQ] = useState<Q>(null);
  const [loading, setLoading] = useState(true);
  const [coupon, setCoupon] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [form, setForm] = useState<any>({});
  const [pinInfo, setPinInfo] = useState<{ pin: string; ok: boolean; text: string } | null>(null);
  const auto = useRef<{ city?: string; state?: string }>({});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [pay, setPay] = useState<'razorpay' | 'cod' | 'upi'>('razorpay');
  const [busy, setBusy] = useState(false);
  const [topErr, setTopErr] = useState('');
  const idem = useRef<string>('');
  const items = useMemo(() => cart.lines.map((l) => ({ variant_id: l.variant_id, qty: l.qty })), [cart.lines]);
  const key = JSON.stringify(items);

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem('shf_addr') || 'null'); if (s) setForm((f: any) => ({ ...f, ...s })); const c = sessionStorage.getItem('shf_coupon'); if (c) { setCoupon(c); setCouponInput(c); } } catch {} }, []);
  useEffect(() => { idem.current = ''; }, [key, coupon, pay]); // any change = new checkout attempt

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [step]);

  // PIN code → city and state (India Post data, looked up on our server)
  useEffect(() => {
    const pin = String(form.pin || '').trim();
    if (!/^[1-9]\d{5}$/.test(pin)) { setPinInfo(null); return; }
    if (pinInfo?.pin === pin) return;
    let live = true;
    setPinInfo({ pin: '', ok: true, text: 'Finding your city…' });
    fetch('/api/pincode?pin=' + pin).then((r) => r.json()).then((r) => {
      if (!live) return;
      if (r.ok) {
        setForm((f: any) => {
          const n = { ...f };
          if (!f.city || f.city === auto.current.city) n.city = r.city;
          if (!f.state || f.state === auto.current.state) n.state = r.state;
          return n;
        });
        auto.current = { city: r.city, state: r.state };
        setErrs((e) => { const x = { ...e }; delete x.pin; delete x.city; delete x.state; return x; });
        setPinInfo({ pin, ok: true, text: `${r.city}, ${r.state}` });
      } else setPinInfo({ pin, ok: false, text: r.notFound ? 'We couldn’t find this PIN code. Please check it, or type your city and state.' : '' });
    }).catch(() => {});
    return () => { live = false; };
  }, [form.pin]); // eslint-disable-line

  const refresh = useCallback(async () => {
    if (!cart.ready) return;
    if (!items.length) { setQ(null); setLoading(false); return; }
    setLoading(true);
    const pin = /^[1-9]\d{5}$/.test(String(form.pin || '').trim()) ? String(form.pin).trim() : undefined;
    const r = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, coupon, pin }) }).then((x) => x.json()).catch(() => null);
    setLoading(false);
    if (!r || r.error) { setTopErr(r?.error || 'Couldn’t load prices. Check your connection.'); return; }
    setQ(r);
    if (!r.online && pay === 'razorpay') setPay(r.upi ? 'upi' : 'cod');
    if (!r.upi && pay === 'upi') setPay(r.online ? 'razorpay' : 'cod');
    // keep the saved cart in line with live prices and names
    const next = cart.lines.filter((l) => r.lines.some((x: any) => x.variant_id === l.variant_id)).map((l) => {
      const x = r.lines.find((y: any) => y.variant_id === l.variant_id);
      return { ...l, name: x.name, price: x.price, label: x.variant, image: x.image, slug: x.slug };
    });
    if (JSON.stringify(next) !== JSON.stringify(cart.lines)) cart.replace(next);
  }, [key, coupon, form.pin, cart.ready]); // eslint-disable-line
  useEffect(() => { refresh(); }, [refresh]);

  const problems: Record<string, string> = {};
  (q?.problems || []).forEach((p: any) => { problems[p.variant_id] = p.message; });
  const fixCart = () => {
    const next = cart.lines.map((l) => { const x = q.lines.find((y: any) => y.variant_id === l.variant_id); return x ? { ...l, qty: Math.min(l.qty, Math.max(0, x.stock)) } : { ...l, qty: 0 }; }).filter((l) => l.qty > 0);
    cart.replace(next);
  };

  const steps = (
    <ol className="steps" aria-label="Checkout steps">
      {(['cart', 'details', 'pay'] as Step[]).map((s, i, arr) => {
        const at = arr.indexOf(step);
        return <li key={s} className={i < at ? 'past' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>{s === 'cart' ? 'Cart' : s === 'details' ? 'Details' : 'Payment'}</li>;
      })}
      <li>Done</li>
    </ol>
  );

  if (cart.ready && !cart.lines.length) {
    return <>{steps}<div className="ck"><div className="empty full"><h1 className="ph1">Your cart is empty</h1><p>Add a few homemade favourites and they’ll show up here.</p><Link className="btn primary" href="/shop">Browse the pantry</Link></div></div></>;
  }
  if (!q) return <>{steps}<div className="ck"><p className="loading" role="status">{topErr || 'Loading your cart…'}</p></div></>;

  const waOrder = waHref(whatsapp, `Hi ${bizName}, I would like to order:\n` + q.lines.map((x: any) => `• ${x.name} (${x.variant}) × ${x.qty} = ${R(x.total)}`).join('\n') + `\nTotal: ${R(q.total)}`);

  const summary = (cta: React.ReactNode) => (
    <aside className="sum" aria-label="Order summary" aria-busy={loading}>
      <h2>Order summary</h2>
      {step === 'cart' && (
        <form className="coupon" onSubmit={(e) => { e.preventDefault(); const c = coupon ? '' : couponInput.trim(); setCoupon(c); try { c ? sessionStorage.setItem('shf_coupon', c) : sessionStorage.removeItem('shf_coupon'); } catch {} if (!c) setCouponInput(''); }}>
          <label className="sr" htmlFor="cpn">Coupon code</label>
          <input id="cpn" placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} autoComplete="off" disabled={!!coupon} />
          <button type="submit" className="btn ghost sm">{coupon ? 'Remove' : 'Apply'}</button>
        </form>
      )}
      {q.coupon && <p className={'cmsg ' + (q.coupon.applied ? 'ok' : 'err')}>{q.coupon.message}</p>}
      <div className="row"><span>Subtotal ({q.lines.reduce((n: number, l: any) => n + l.qty, 0)} items)</span><span>{R(q.subtotal)}</span></div>
      {q.discount > 0 && <div className="row disc"><span>Discount</span><span>−{R(q.discount)}</span></div>}
      <div className="row"><span>Delivery{q.delivery_info.pin ? ` to ${q.delivery_info.pin}` : ''}</span><span>{q.delivery ? R(q.delivery) : 'Free'}</span></div>
      {q.delivery_info.message && <p className="note">{String(q.delivery_info.message || '').replace(/\.$/, '')}{q.delivery_info.message ? '.' : ''}{q.delivery_info.pin && !q.delivery_info.blocked ? ` Estimated delivery: ${q.delivery_info.eta}.` : ''}</p>}
      <div className="row tot"><span>Total</span><span>{R(q.total)}</span></div>
      {cta}
    </aside>
  );

  async function place() {
    setTopErr('');
    const e = validate(form);
    if (Object.keys(e).length) { setErrs(e); setStep('details'); return; }
    if (q.problems.length) { setStep('cart'); return; }
    setBusy(true);
    if (!idem.current) idem.current = uid();
    try { localStorage.setItem('shf_addr', JSON.stringify({ ...form, instructions: '' })); } catch {}
    const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, coupon, method: pay, idem_key: idem.current, customer: form }) })
      .then(async (x) => ({ status: x.status, ...(await x.json().catch(() => ({}))) })).catch(() => ({ status: 0, error: 'Couldn’t reach the shop. Check your connection and try again.' }));
    if (r.error) {
      setBusy(false); setTopErr(r.error);
      if (r.fields) { setErrs(r.fields); setStep('details'); }
      if (r.problems) { refresh(); setStep('cart'); }
      return;
    }
    const done = () => { cart.clear(); try { sessionStorage.removeItem('shf_coupon'); } catch {} router.push(`/order/${r.order.number}?t=${r.order.token}`); };
    if (!r.razorpay) return done();
    const okScript = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!okScript || !window.Razorpay) { setBusy(false); setTopErr('The payment window couldn’t load. Check your connection and tap Pay again.'); return; }
    const rz = new window.Razorpay({
      key: r.razorpay.key, amount: r.razorpay.amount, currency: 'INR', name: bizName, description: `Order ${r.order.number}`, order_id: r.razorpay.order_id,
      prefill: { name: r.razorpay.name, email: r.razorpay.email, contact: '+91' + r.razorpay.phone }, theme: { color: '#A84E16' },
      notes: { order_number: r.order.number },
      handler: async (resp: any) => {
        const v = await fetch('/api/payments/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(resp) }).then((x) => x.json()).catch(() => null);
        if (v && v.number) done();
        else { setBusy(false); setTopErr((v && v.error) || 'We couldn’t confirm the payment yet. Don’t pay again: if money was taken, your order will be confirmed automatically.'); }
      },
      modal: { ondismiss: () => { setBusy(false); setTopErr('Payment wasn’t completed. Tap Pay to try again, or choose cash on delivery.'); } },
    });
    rz.on('payment.failed', (resp: any) => {
      fetch('/api/payments/failed', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ razorpay_payment_id: resp?.error?.metadata?.payment_id }) }).catch(() => {});
    });
    rz.open();
  }

  if (step === 'cart') {
    return (
      <>{steps}<div className="ck">
        <div className="main"><h1 className="ph1">Your cart</h1>
          {q.problems.length > 0 && <div className="warn" role="alert"><p>{q.problems.map((p: any) => p.message).join(' ')}</p><button type="button" className="btn ghost sm" onClick={fixCart}>Update my cart</button></div>}
          <div className="lines">
            {cart.lines.map((l) => {
              const x = q.lines.find((y: any) => y.variant_id === l.variant_id);
              if (!x) return null;
              return (
                <div className="line" key={l.variant_id}>
                  <Link href={`/product/${x.slug}`}><img src={x.image} alt="" /></Link>
                  <div className="li">
                    <Link href={`/product/${x.slug}`} className="nm">{x.name}</Link>
                    <span className="sz">{x.variant} · {R(x.price)} each</span>
                    {problems[l.variant_id] && <span className="lerr">{problems[l.variant_id]}</span>}
                    <div className="lr">
                      <div className="qty sm">
                        <button type="button" aria-label={`Decrease quantity of ${x.name}`} onClick={() => cart.setQty(l.variant_id, l.qty - 1)}>−</button>
                        <span>{l.qty}</span>
                        <button type="button" aria-label={`Increase quantity of ${x.name}`} disabled={l.qty >= Math.min(20, x.stock)} onClick={() => cart.setQty(l.variant_id, l.qty + 1)}>+</button>
                      </div>
                      <b>{R(x.price * l.qty)}</b>
                    </div>
                    <button type="button" className="rm" onClick={() => { cart.remove(l.variant_id); cart.toast(`Removed ${x.name} from your cart.`); }}>Remove</button>
                  </div>
                </div>
              );
            })}
          </div>
          <Link className="link back" href="/shop">← Continue shopping</Link>
        </div>
        {summary(<>
          <button type="button" className="btn primary big" disabled={q.problems.length > 0} onClick={() => setStep('details')}>Checkout · {R(q.total)}</button>
          <a className="btn wa big" href={waOrder}>Send this order on WhatsApp</a>
        </>)}
      </div></>
    );
  }

  if (step === 'details') {
    return (
      <>{steps}<div className="ck">
        <div className="main"><h1 className="ph1">Delivery details</h1><p className="psub">No account needed.</p>
          {topErr && <p className="ferr banner" role="alert">{topErr}</p>}
          <form className="df" noValidate onSubmit={(e) => e.preventDefault()}>
            {FIELDS.map(([k, label, type, ac, , wide]) => (
              <label key={k} className={'fl' + (wide ? ' wide' : '')}><span>{label}</span>
                <input name={k} type={type} autoComplete={ac} inputMode={k === 'phone' || k === 'pin' ? 'numeric' : undefined} value={form[k] || ''}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })} aria-invalid={errs[k] ? true : undefined} maxLength={k === 'pin' ? 6 : k === 'instructions' ? 300 : 120} />
                {errs[k] && <em>{errs[k]}</em>}
                {k === 'pin' && !errs.pin && pinInfo?.text && <small className={!pinInfo.pin ? 'pinwait' : pinInfo.ok ? 'pinok' : 'pinbad'} role="status">{pinInfo.ok && pinInfo.pin ? '✓ ' : ''}{pinInfo.text}</small>}
              </label>
            ))}
          </form>
          <button type="button" className="link back" onClick={() => setStep('cart')}>← Back to cart</button>
        </div>
        {summary(<button type="button" className="btn primary big" onClick={() => {
          const e = validate(form); setErrs(e);
          if (Object.keys(e).length) { setTimeout(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement)?.focus(), 0); return; }
          if (q.delivery_info.blocked) { setErrs({ pin: q.delivery_info.message }); return; }
          setTopErr(''); setStep('pay');
        }}>Continue to payment</button>)}
      </div></>
    );
  }

  const options: [('razorpay' | 'cod' | 'upi'), string, string, boolean][] = [
    ['upi', 'PhonePe / Google Pay', 'Pay by UPI in your app. The amount is filled in for you', !!q.upi],
    ['razorpay', 'Pay online', 'UPI (Google Pay, PhonePe, Paytm), cards, net banking and wallets, secured by Razorpay', !!q.online],
    ['cod', 'Cash on delivery', 'Pay in cash or UPI when your order arrives', !!q.delivery_info.cod],
  ];
  return (
    <>{steps}<div className="ck">
      <div className="main"><h1 className="ph1">Payment</h1>
        <p className="psub">Delivering to {form.name}, {form.city} {form.pin} · <button type="button" className="link inl" onClick={() => setStep('details')}>Change</button></p>
        {topErr && <p className="ferr banner" role="alert">{topErr}</p>}
        <div className="pays" role="radiogroup" aria-label="Payment method">
          {!q.online && !q.upi && q.online_planned && <div className="payoff" aria-disabled="true"><span className="dot" /><span><b>Pay online</b><small>UPI, cards and net banking are being set up. Please choose cash on delivery for now.</small></span></div>}
          {options.filter((o) => o[3]).map(([k, t, d]) => (
            <button type="button" role="radio" key={k} aria-checked={pay === k} onClick={() => setPay(k)}><span className="dot" /><span><b>{t}</b><small>{d}</small></span></button>
          ))}
          {!options.some((o) => o[3]) && <p className="note">Online payment and cash on delivery aren’t available for this order. Please <a href={waOrder}>order on WhatsApp</a>.</p>}
        </div>
        {pay === 'razorpay' && testMode && <p className="note">Test mode: no real money is taken. Use Razorpay’s test UPI ID success@razorpay or a test card.</p>}
        <button type="button" className="link back" onClick={() => setStep('details')}>← Back to details</button>
      </div>
      {summary(<><button type="button" className="btn primary big" disabled={busy || !options.find((o) => o[0] === pay)?.[3]} onClick={place}>
        {busy ? 'Please wait…' : pay === 'cod' ? `Place order · ${R(q.total)}` : pay === 'upi' ? `Place order & pay ${R(q.total)}` : `Pay ${R(q.total)}`}
      </button>
        <p className="agree">By placing this order you agree to our <a href="/terms" target="_blank">Terms &amp; conditions</a>, <a href="/refund-policy" target="_blank">Refund &amp; cancellation policy</a>, <a href="/shipping-policy" target="_blank">Shipping policy</a> and <a href="/privacy-policy" target="_blank">Privacy policy</a>.</p></>)}
    </div></>
  );
}
