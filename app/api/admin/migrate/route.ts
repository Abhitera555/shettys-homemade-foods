import { put } from '@vercel/blob';
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { clearAll } from '@/lib/cache';
import { SCHEMA_SQL } from '@/lib/schema';
import { splitSql } from '@/lib/sqlsplit';
import { ok, fail, body, handle } from '@/lib/http';
import { limited, clientIp } from '@/lib/rate';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Parent tables first, so foreign keys are satisfied. rate_hits is not copied. */
const TABLES: [string, string][] = [
  ['settings', 'id'], ['admin_users', 'user_id'], ['categories', 'id'], ['products', 'id'], ['product_variants', 'id'],
  ['gallery_albums', 'id'], ['gallery_items', 'id'], ['customers', 'id'], ['customer_addresses', 'id'], ['coupons', 'id'],
  ['delivery_rules', 'id'], ['orders', 'id'], ['order_items', 'id'], ['order_events', 'id'], ['payment_transactions', 'id'],
  ['testimonials', 'id'], ['newsletter_subscribers', 'id'], ['enquiries', 'id'], ['pages', 'id'], ['banners', 'id'],
];

/**
 * One-time move from Supabase to Neon + Vercel Blob. Needs the ADMIN_SETUP_CODE.
 * Safe to run again: existing rows are kept, and uploaded files are copied only once per run.
 * POST { code, step: 'schema' | 'data' }   (run 'schema' first, then 'data')
 */
export const POST = handle(async (req) => {
  if (await limited('migrate:' + (await clientIp()), 10, 900)) return fail('Too many attempts. Please wait 15 minutes.', 429);
  const b = await body(req);
  const code = process.env.ADMIN_SETUP_CODE || '';
  if (!code || String(b.code || '').trim() !== code) return fail('That setup code is not right.', 403);
  const sb = db();

  if (b.step === 'schema') {
    const statements = splitSql(SCHEMA_SQL);
    for (const st of statements) await sb.sql(st);
    return ok({ ok: true, statements: statements.length });
  }

  if (b.step !== 'data') return fail('Unknown step.', 400);
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, ''), key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) return fail('The old Supabase keys are no longer set, so there is nothing to copy from.', 400);
  const H = { apikey: key, Authorization: `Bearer ${key}` };

  const mediaPrefix = `${url}/storage/v1/object/public/media/`;
  const moved = new Map<string, string>();
  async function moveFile(src: string) {
    if (moved.has(src)) return moved.get(src)!;
    if (!env.blobToken) throw new Error('Connect a Vercel Blob store first.');
    const r = await fetch(src);
    if (!r.ok) throw new Error(`Couldn’t download ${src} (${r.status})`);
    const path = src.slice(mediaPrefix.length).split('?')[0];
    const blob = await put(path, Buffer.from(await r.arrayBuffer()), {
      access: 'public', token: env.blobToken, contentType: r.headers.get('content-type') || undefined, addRandomSuffix: true, cacheControlMaxAge: 31536000,
    });
    moved.set(src, blob.url);
    return blob.url;
  }
  /** Replace every Supabase file link inside a row (any column, any depth). */
  async function relink(row: any) {
    let json = JSON.stringify(row);
    const found = [...new Set(json.match(new RegExp(mediaPrefix.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '[^"\\s)\\\\]+', 'g')) || [])];
    for (const f of found) json = json.split(f).join(await moveFile(f));
    return JSON.parse(json);
  }

  const counts: Record<string, number> = {};
  for (const [table, pk] of TABLES) {
    const r = await fetch(`${url}/rest/v1/${table}?select=*&limit=100000`, { headers: H, cache: 'no-store' });
    if (!r.ok) return fail(`Couldn’t read ${table} from Supabase (${r.status}).`, 502);
    let rows: any[] = await r.json();
    rows = await Promise.all(rows.map(relink));
    if (table === 'admin_users') rows = rows.map((u) => ({ ...u, password_hash: null, session_version: 1 }));
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await sb.from(table).upsert(rows.slice(i, i + 200), { onConflict: pk, ignoreDuplicates: true });
      if (error) return fail(`Couldn’t copy ${table}: ${error.message}`, 500);
    }
    counts[table] = rows.length;
  }
  // next order number continues after the highest one copied
  await sb.sql(`select setval('order_number_seq', greatest(1001, coalesce((select max(nullif(regexp_replace(number, '\\D', '', 'g'), '')::bigint) from orders), 1000) + 1), false)`);
  clearAll();
  return ok({ ok: true, counts, files: moved.size });
});
