import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { Document, Page, View, Text, Image, StyleSheet, Font, renderToBuffer } from '@react-pdf/renderer';
import type { InvoiceData } from './invoice';

/* Fira Sans includes the ₹ sign (PDF built-in fonts don't). Files ship with the function; the site URL is a fallback. */
let ready = false;
function local(rel: string) {
  const p = path.join(process.cwd(), rel);
  return fs.existsSync(p) ? p : null;
}
function setup(site: string) {
  if (ready) return;
  Font.register({
    family: 'Fira',
    fonts: [
      { src: local('assets/fonts/FiraSans-Regular.ttf') || `${site}/fonts/FiraSans-Regular.ttf`, fontWeight: 400 },
      { src: local('assets/fonts/FiraSans-SemiBold.ttf') || `${site}/fonts/FiraSans-SemiBold.ttf`, fontWeight: 600 },
    ],
  });
  Font.registerHyphenationCallback((w) => [w]);
  ready = true;
}

const C = { ink: '#3B2416', muted: '#6B4A36', line: '#E2CDB0', soft: '#FBF4E8', accent: '#7E2A25', red: '#B3261E' };
const S = StyleSheet.create({
  page: { fontFamily: 'Fira', fontSize: 9.5, color: C.ink, paddingTop: 34, paddingBottom: 56, paddingHorizontal: 36, lineHeight: 1.4 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 14, borderBottomWidth: 1.5, borderBottomColor: C.accent },
  brand: { flexDirection: 'row', alignItems: 'flex-start', width: '58%' },
  logo: { width: 46, height: 46, marginRight: 10 },
  name: { fontSize: 15, fontWeight: 600, marginBottom: 2 },
  small: { fontSize: 8.5, color: C.muted },
  right: { width: '40%', alignItems: 'flex-end' },
  title: { fontSize: 18, fontWeight: 600, color: C.accent, marginBottom: 4 },
  kv: { flexDirection: 'row', justifyContent: 'flex-end' },
  k: { color: C.muted, marginRight: 6 },
  stamp: { marginTop: 10, padding: 6, borderWidth: 1, borderColor: C.red, color: C.red, fontWeight: 600, textAlign: 'center' },
  parties: { flexDirection: 'row', marginTop: 14, marginBottom: 12 },
  box: { flex: 1, padding: 10, backgroundColor: C.soft, borderRadius: 4 },
  boxGap: { width: 10 },
  label: { fontSize: 7.5, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 3 },
  strong: { fontWeight: 600 },
  th: { flexDirection: 'row', backgroundColor: C.ink, color: '#FFF8EE', paddingVertical: 5, paddingHorizontal: 6, fontWeight: 600, fontSize: 8.5 },
  tr: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 6, borderBottomWidth: 0.6, borderBottomColor: C.line },
  num: { textAlign: 'right' },
  totals: { flexDirection: 'row', marginTop: 10 },
  words: { flex: 1, paddingRight: 16 },
  sum: { width: 200 },
  srow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2.5 },
  grand: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, marginTop: 4, borderTopWidth: 1, borderTopColor: C.ink, fontSize: 12, fontWeight: 600 },
  gstT: { marginTop: 14 },
  notes: { marginTop: 18, paddingTop: 10, borderTopWidth: 0.6, borderTopColor: C.line },
  foot: { position: 'absolute', bottom: 24, left: 36, right: 36, flexDirection: 'row', justifyContent: 'space-between', fontSize: 7.5, color: C.muted },
});

const inr = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export type PdfInput = { number: string; data: InvoiceData; paymentStatus: string; paymentRef: string | null; cancelled: boolean; logo: Buffer | string };

function InvoiceDoc({ number, data: d, paymentStatus, paymentRef, cancelled, logo }: PdfInput) {
  const gst = d.gst;
  // column widths (percent of the table row)
  const cols = gst
    ? { n: '5%', item: '33%', hsn: '10%', size: '11%', qty: '7%', rate: '8%', price: '12%', amt: '14%' }
    : { n: '6%', item: '44%', hsn: '0%', size: '14%', qty: '8%', rate: '0%', price: '13%', amt: '15%' };
  const seller = d.seller;
  return (
    <Document title={`${d.title} ${number}`} author={seller.legal_name || seller.name} subject={`Order ${d.order.number}`} creator={seller.name} producer={seller.name}>
      <Page size="A4" style={S.page}>
        <View style={S.top}>
          <View style={S.brand}>
            <Image style={S.logo} src={logo as any} />
            <View style={{ flex: 1 }}>
              <Text style={S.name}>{seller.name}</Text>
              {seller.legal_name && seller.legal_name !== seller.name ? <Text style={S.small}>{seller.legal_name}</Text> : null}
              {seller.address ? <Text style={S.small}>{seller.address}</Text> : null}
              <Text style={S.small}>{[seller.phone, seller.email].filter(Boolean).join('  ·  ')}</Text>
              {seller.fssai ? <Text style={S.small}>FSSAI Lic. No.: {seller.fssai}</Text> : null}
              {seller.gst ? <Text style={S.small}>GSTIN: {seller.gst}  ·  State: {seller.state}</Text> : null}
            </View>
          </View>
          <View style={S.right}>
            <Text style={S.title}>{d.title}</Text>
            <View style={S.kv}><Text style={S.k}>Invoice no.</Text><Text style={S.strong}>{number}</Text></View>
            <View style={S.kv}><Text style={S.k}>Invoice date</Text><Text>{day(d.issued_at)}</Text></View>
            <View style={S.kv}><Text style={S.k}>Order no.</Text><Text>{d.order.number}</Text></View>
            <View style={S.kv}><Text style={S.k}>Order date</Text><Text>{day(d.order.date)}</Text></View>
          </View>
        </View>

        {cancelled ? <Text style={S.stamp}>This order was cancelled. Any amount paid is refunded as per our refund policy.</Text> : null}

        <View style={S.parties}>
          <View style={S.box}>
            <Text style={S.label}>Bill to / ship to</Text>
            <Text style={S.strong}>{d.buyer.name}</Text>
            {d.buyer.lines.map((l, i) => <Text key={i}>{l}</Text>)}
            <Text>{d.buyer.state}</Text>
            <Text style={S.small}>Phone {d.buyer.phone}{d.buyer.email ? `  ·  ${d.buyer.email}` : ''}</Text>
          </View>
          <View style={S.boxGap} />
          <View style={S.box}>
            <Text style={S.label}>Payment</Text>
            <Text style={S.strong}>{d.payment.label}</Text>
            <Text>{paymentStatus}</Text>
            {paymentRef ? <Text style={S.small}>Reference: {paymentRef}</Text> : null}
            {gst ? <Text style={[S.small, { marginTop: 4 }]}>Place of supply: {d.buyer.state}</Text> : null}
          </View>
        </View>

        <View style={S.th} fixed>
          <Text style={{ width: cols.n }}>#</Text>
          <Text style={{ width: cols.item }}>Item</Text>
          {gst ? <Text style={{ width: cols.hsn }}>HSN</Text> : null}
          <Text style={{ width: cols.size }}>Pack</Text>
          <Text style={[{ width: cols.qty }, S.num]}>Qty</Text>
          {gst ? <Text style={[{ width: cols.rate }, S.num]}>GST</Text> : null}
          <Text style={[{ width: cols.price }, S.num]}>Price</Text>
          <Text style={[{ width: cols.amt }, S.num]}>Amount</Text>
        </View>
        {d.items.map((l, i) => (
          <View style={S.tr} key={i} wrap={false}>
            <Text style={{ width: cols.n }}>{i + 1}</Text>
            <Text style={{ width: cols.item }}>{l.name}</Text>
            {gst ? <Text style={{ width: cols.hsn }}>{l.hsn || '—'}</Text> : null}
            <Text style={{ width: cols.size }}>{l.variant}</Text>
            <Text style={[{ width: cols.qty }, S.num]}>{l.qty}</Text>
            {gst ? <Text style={[{ width: cols.rate }, S.num]}>{l.rate ?? 0}%</Text> : null}
            <Text style={[{ width: cols.price }, S.num]}>{inr(l.price)}</Text>
            <Text style={[{ width: cols.amt }, S.num]}>{inr(l.total)}</Text>
          </View>
        ))}

        <View style={S.totals} wrap={false}>
          <View style={S.words}>
            <Text style={S.label}>Amount in words</Text>
            <Text>{d.words}</Text>
          </View>
          <View style={S.sum}>
            <View style={S.srow}><Text>Subtotal</Text><Text>{inr(d.subtotal)}</Text></View>
            {d.discount > 0 ? <View style={S.srow}><Text>Discount{d.coupon ? ` (${d.coupon})` : ''}</Text><Text>−{inr(d.discount)}</Text></View> : null}
            <View style={S.srow}><Text>Delivery</Text><Text>{d.delivery > 0 ? inr(d.delivery) : 'Free'}</Text></View>
            <View style={S.grand}><Text>Total</Text><Text>{inr(d.total)}</Text></View>
          </View>
        </View>

        {gst ? (
          <View style={S.gstT} wrap={false}>
            <Text style={S.label}>GST summary (included in the prices above)</Text>
            <View style={S.th}>
              <Text style={{ width: '16%' }}>Rate</Text>
              <Text style={[{ width: '24%' }, S.num]}>Taxable value</Text>
              {gst.intra ? <><Text style={[{ width: '20%' }, S.num]}>CGST</Text><Text style={[{ width: '20%' }, S.num]}>SGST</Text></> : <Text style={[{ width: '40%' }, S.num]}>IGST</Text>}
              <Text style={[{ width: '20%' }, S.num]}>Total tax</Text>
            </View>
            {gst.rows.map((r, i) => (
              <View style={S.tr} key={i}>
                <Text style={{ width: '16%' }}>{r.rate}%</Text>
                <Text style={[{ width: '24%' }, S.num]}>{inr(r.taxable)}</Text>
                {gst.intra ? <><Text style={[{ width: '20%' }, S.num]}>{inr(r.cgst)}</Text><Text style={[{ width: '20%' }, S.num]}>{inr(r.sgst)}</Text></> : <Text style={[{ width: '40%' }, S.num]}>{inr(r.igst)}</Text>}
                <Text style={[{ width: '20%' }, S.num]}>{inr(r.cgst + r.sgst + r.igst)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={S.notes} wrap={false}>
          {d.notes.map((n, i) => <Text key={i} style={S.small}>{n}</Text>)}
          <Text style={S.small}>Questions about this order? {[seller.phone, seller.email].filter(Boolean).join(' or ')}{seller.site ? `  ·  ${seller.site.replace(/^https?:\/\//, '')}` : ''}</Text>
          <Text style={[S.small, { marginTop: 6 }]}>Thank you for supporting a homemade food business.</Text>
        </View>

        <View style={S.foot} fixed>
          <Text>{seller.name}  ·  {d.title} {number}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function invoicePdf(input: Omit<PdfInput, 'logo'>) {
  setup(input.data.seller.site);
  const lp = local('public/img/logo-invoice.png');
  const logo: any = lp ? { data: fs.readFileSync(lp), format: 'png' } : `${input.data.seller.site}/img/logo-invoice.png`;
  return renderToBuffer(<InvoiceDoc {...input} logo={logo} />);
}
