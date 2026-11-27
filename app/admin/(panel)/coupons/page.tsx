'use client';
import { Resource } from '@/components/admin/Resource';
const R = (n: any) => '₹' + Number(n || 0).toLocaleString('en-IN');
export default function Coupons() {
  return <Resource c={{
    table: 'coupons', title: 'Coupons & discounts', singular: 'coupon',
    sub: 'Customers type the code in their cart. Discounts are checked on the server at checkout.',
    defaults: { kind: 'percent', enabled: true, min_order: 0 },
    cols: [
      { label: 'Code', render: (r) => <span><span className="nm">{r.code}</span><span className="sub">{r.kind === 'percent' ? `${Number(r.value)}% off` : `${R(r.value)} off`}{Number(r.min_order) ? ` · min ${R(r.min_order)}` : ''}{r.max_discount ? ` · up to ${R(r.max_discount)}` : ''}</span></span> },
      { label: 'Used', render: (r) => `${r.used_count}${r.usage_limit ? ' / ' + r.usage_limit : ''}` },
      { label: 'Valid', render: (r) => r.expires_at ? `until ${new Date(r.expires_at).toLocaleDateString('en-IN')}` : 'No end date' },
      { label: 'Status', render: (r) => { const exp = r.expires_at && new Date(r.expires_at) < new Date(); return <span className={'pill ' + (r.enabled && !exp ? 'ok' : 'out')}>{!r.enabled ? 'Off' : exp ? 'Expired' : 'Active'}</span>; } },
    ],
    fields: [
      { k: 'code', label: 'Code', type: 'text', placeholder: 'e.g. DIWALI15', hint: 'Letters and numbers, no spaces.' },
      { k: 'kind', label: 'Discount type', type: 'select', options: [['percent', 'Percentage off'], ['fixed', 'Fixed amount off (₹)']] },
      { k: 'value', label: 'Discount', type: 'number', hint: 'Percent or rupees, depending on the type.' },
      { k: 'min_order', label: 'Minimum order (₹)', type: 'money', hint: '0 for no minimum.' },
      { k: 'max_discount', label: 'Maximum discount (₹, optional)', type: 'money' },
      { k: 'usage_limit', label: 'Total uses allowed (optional)', type: 'number' },
      { k: 'starts_at', label: 'Starts (optional)', type: 'date' },
      { k: 'expires_at', label: 'Ends (optional)', type: 'date' },
      { k: 'category_ids', label: 'Only for these categories (optional)', type: 'multi', optionsFrom: { url: '/api/admin/r/categories?per=200', value: 'id', label: 'name' } },
      { k: 'product_ids', label: 'Only for these products (optional)', type: 'multi', optionsFrom: { url: '/api/admin/products?lite=1', value: 'id', label: 'name' } },
      { k: 'enabled', label: 'Coupon is active', type: 'bool', wide: true },
    ],
  }} />;
}
