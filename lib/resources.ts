import 'server-only';
import { slugify } from './format';

type T = 'text' | 'longtext' | 'int' | 'num' | 'bool' | 'date' | 'uuid' | 'uuid[]' | 'slug' | 'code' | 'url';
export type Res = {
  area: string;
  fields: Record<string, T>;
  required?: string[];
  order: [string, boolean][]; // [column, ascending]
  search?: string[];
  filters?: string[];
  slugFrom?: string;
  sortable?: boolean;
  readOnly?: boolean;
  select?: string;
  noCreate?: boolean;
};

export const RESOURCES: Record<string, Res> = {
  categories: { area: 'categories', fields: { name: 'text', slug: 'slug', description: 'longtext', image: 'url', enabled: 'bool', seo_title: 'text', seo_description: 'longtext', sort: 'int' }, required: ['name'], order: [['sort', true], ['name', true]], search: ['name'], slugFrom: 'name', sortable: true },
  testimonials: { area: 'testimonials', fields: { name: 'text', location: 'text', body: 'longtext', rating: 'int', verified: 'bool', published: 'bool', sort: 'int' }, required: ['name', 'body'], order: [['sort', true], ['created_at', false]], search: ['name', 'body'], sortable: true },
  coupons: { area: 'coupons', fields: { code: 'code', kind: 'text', value: 'num', min_order: 'num', max_discount: 'num', starts_at: 'date', expires_at: 'date', usage_limit: 'int', enabled: 'bool', category_ids: 'uuid[]', product_ids: 'uuid[]' }, required: ['code', 'kind', 'value'], order: [['created_at', false]], search: ['code'] },
  banners: { area: 'banners', fields: { placement: 'text', title: 'text', subtitle: 'longtext', image: 'url', cta_text: 'text', cta_url: 'text', starts_at: 'date', ends_at: 'date', enabled: 'bool', sort: 'int' }, required: ['image', 'placement'], order: [['placement', true], ['sort', true]], search: ['title'], filters: ['placement'], sortable: true },
  pages: { area: 'pages', fields: { title: 'text', slug: 'slug', body: 'longtext', seo_title: 'text', seo_description: 'longtext', published: 'bool', in_footer: 'bool', sort: 'int' }, required: ['title'], order: [['sort', true], ['title', true]], search: ['title', 'slug'], slugFrom: 'title', sortable: true },
  delivery_rules: { area: 'shipping', fields: { label: 'text', pin_prefix: 'code', fee: 'num', eta: 'text', cod: 'bool', blocked: 'bool', enabled: 'bool', sort: 'int' }, required: ['label', 'pin_prefix'], order: [['sort', true], ['pin_prefix', true]], search: ['label', 'pin_prefix'], sortable: true },
  gallery_albums: { area: 'gallery', fields: { name: 'text', slug: 'slug', enabled: 'bool', sort: 'int' }, required: ['name'], order: [['sort', true]], slugFrom: 'name', sortable: true },
  gallery_items: { area: 'gallery', fields: { album_id: 'uuid', type: 'text', url: 'url', poster: 'url', title: 'text', caption: 'text', alt: 'text', on_home: 'bool', published: 'bool', sort: 'int' }, required: ['url', 'type'], order: [['sort', true], ['created_at', true]], search: ['title', 'caption'], filters: ['album_id'], sortable: true, select: '*, album:gallery_albums(name)' },
  enquiries: { area: 'enquiries', fields: { status: 'text' }, order: [['created_at', false]], search: ['name', 'phone', 'message'], filters: ['status'], noCreate: true },
  newsletter_subscribers: { area: 'subscribers', fields: {}, order: [['created_at', false]], search: ['email'], noCreate: true },
  customers: { area: 'customers', fields: {}, order: [['last_order_at', false]], search: ['name', 'phone', 'email'], readOnly: true, noCreate: true },
};

export function clean(res: Res, input: any) {
  const out: any = {}; const errors: Record<string, string> = {};
  for (const [k, t] of Object.entries(res.fields)) {
    if (!(k in input)) continue;
    let v = input[k];
    if (v === '' || v === undefined) v = null;
    switch (t) {
      case 'text': case 'url': v = v == null ? null : String(v).trim().slice(0, 300); break;
      case 'longtext': v = v == null ? null : String(v).slice(0, 20000); break;
      case 'code': v = v == null ? null : String(v).trim().toUpperCase().replace(/\s+/g, '').slice(0, 40); break;
      case 'slug': v = v == null ? null : slugify(String(v)).slice(0, 80); break;
      case 'int': v = v == null ? null : Math.round(Number(v)); if (v != null && !Number.isFinite(v)) errors[k] = 'Enter a whole number.'; break;
      case 'num': v = v == null ? null : Number(v); if (v != null && (!Number.isFinite(v) || v < 0)) errors[k] = 'Enter a number of 0 or more.'; break;
      case 'bool': v = !!v; break;
      case 'date': v = v == null ? null : new Date(v).toISOString(); break;
      case 'uuid': v = v == null ? null : String(v); break;
      case 'uuid[]': v = Array.isArray(v) ? v.filter((x) => /^[0-9a-f-]{36}$/i.test(String(x))) : []; break;
    }
    if (t === 'url' && v && !/^(https?:\/\/|\/)/.test(v)) errors[k] = 'Use an uploaded file or a link starting with https://';
    out[k] = v;
  }
  if (res.slugFrom && 'slug' in res.fields && !out.slug && input[res.slugFrom]) out.slug = slugify(String(input[res.slugFrom]));
  for (const r of res.required || []) if (out[r] == null || out[r] === '') if (!(input.id && !(r in input))) errors[r] = 'This is required.';
  return { row: out, errors };
}
