import 'server-only';
import { cache } from 'react';
import { db } from './db';
import { dbConfigured } from './env';
import { cached, safe } from './cache';

export const DEFAULT_SETTINGS = {
  business: {
    name: "Shetty's Homemade Foods",
    tagline: 'Rooted in Tradition. Made with Love.',
    phone: '+91 82973 82940',
    whatsapp: '918297382940',
    email: '',
    instagram: '',
    facebook: '',
    address: '',
    hours: '',
    gst: '',
    legal_name: '',           // registered name (proprietor or company), as on PAN/GST/FSSAI
    fssai: '',                // 14-digit FSSAI licence/registration number
    grievance_name: '',
    grievance_designation: 'Grievance Officer',
    grievance_email: '',
    grievance_phone: '',
    jurisdiction: 'Mangaluru, Karnataka',
    state: 'Karnataka',       // state of the business, for GST on invoices (CGST + SGST inside the state, IGST outside)
    logo: '/img/logo.webp',
    announcement: ['Freshly prepared in small batches every week', 'Order on WhatsApp: +91 82973 82940', 'Free delivery on orders above ₹499', 'Homemade laddus, pickles & masalas'],
  },
  home: {
    hero_eyebrow: 'Rooted in Tradition. Made with Love.',
    hero_title: 'A little taste of home, made with a whole lot of love.',
    hero_sub: 'Laddus, pickles, masalas and snacks made in a home kitchen with traditional recipes and natural ingredients.',
    hero_image: '/stock/1695568180842-1fcf31187dd6.jpg',
    hero_alt: 'Golden laddus beside a lit diya',
    story_title: 'Every bite tells a story of tradition, care and love.',
    story_body: "At Shetty's Homemade Foods, food is more than something we eat – it is a memory, a tradition and an expression of love. We prepare every product with care, using thoughtfully selected ingredients and authentic methods.\n\nOur goal is simple – to bring the comfort and flavour of homemade food into every home.",
    story_image: '/stock/1728910156510-77488f19b152.jpg',
    why: [
      { t: 'Homemade with love', d: 'Cooked in a home kitchen, never a factory line.' },
      { t: 'Traditional recipes', d: 'Methods handed down through the family.' },
      { t: 'Quality ingredients', d: 'Jaggery, ghee and seeds we use at our own table.' },
      { t: 'Freshly prepared', d: 'Small batches, made close to dispatch.' },
      { t: 'Carefully packed', d: 'Sealed, cushioned and labelled with care.' },
    ],
    newsletter_title: 'Hear when a fresh batch is ready',
    newsletter_sub: 'Seasonal laddus, festival sweets and new recipes, once or twice a month.',
    sections: [
      { key: 'categories', on: true },
      { key: 'best', on: true },
      { key: 'new', on: true },
      { key: 'story', on: true },
      { key: 'why', on: true },
      { key: 'testimonials', on: true },
      { key: 'gallery', on: true },
      { key: 'newsletter', on: true },
    ],
  },
  shipping: {
    fee: 60,
    free_above: 499,
    cod_enabled: true,
    cod_max: 3000,
    deliver_everywhere: true,
    prep_text: 'Prepared fresh and dispatched within 2–3 days.',
    default_eta: '3–6 working days',
  },
  payments: {
    razorpay_enabled: true,
    // Direct UPI: customer pays this UPI ID in PhonePe / Google Pay; the shop confirms it in the admin.
    upi_enabled: false,
    upi_id: '',
    upi_name: '',
  },
  // Festival / occasion video that pops up on the website
  popup: {
    enabled: false,
    video: '',
    poster: '',
    title: '',
    cta_label: 'Shop now',
    cta_href: '/shop',
    starts_at: '',
    ends_at: '',
    where: 'home',
    delay: 2,
  },
  seo: {
    title: "Shetty's Homemade Foods — Homemade laddus, pickles & masalas",
    description: 'Laddus, pickles, masalas and snacks made in a home kitchen with traditional recipes and natural ingredients. Delivered across India.',
    og_image: '/img/laddu-coconut.webp',
  },
  footer: { about: 'Rooted in Tradition. Made with Love.' },
};
export type Settings = typeof DEFAULT_SETTINGS;

function merge(base: any, over: any): any {
  if (Array.isArray(base)) return Array.isArray(over) ? over : base;
  if (base && typeof base === 'object') {
    const out: any = { ...base };
    for (const k of Object.keys(over || {})) out[k] = k in base ? merge(base[k], over[k]) : over[k];
    return out;
  }
  return over === undefined || over === null ? base : over;
}

const storedSettings = cached('settings', 'row', async () => {
  const { data, error } = await db().from('settings').select('data').eq('id', 1).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.data || {}) as Record<string, unknown>;
});

/** Site settings (cached until an admin saves settings). */
export const getSettings = cache(async (): Promise<Settings> => {
  if (!dbConfigured()) return DEFAULT_SETTINGS;
  return merge(DEFAULT_SETTINGS, await safe('settings', () => storedSettings(), {} as Record<string, unknown>));
});

export async function saveSettingsSection(section: keyof Settings, value: any) {
  const { data } = await db().from('settings').select('data').eq('id', 1).maybeSingle();
  const next = { ...(data?.data || {}), [section]: value };
  const { error } = await db().from('settings').upsert({ id: 1, data: next, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export const waLink = (s: Settings, text: string) =>
  `https://wa.me/${String(s.business.whatsapp).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
