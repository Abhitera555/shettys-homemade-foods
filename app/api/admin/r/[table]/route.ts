import { adminApi } from '@/lib/auth';
import { db } from '@/lib/db';
import { ok, fail, body, handle } from '@/lib/http';
import { RESOURCES, clean } from '@/lib/resources';

export const dynamic = 'force-dynamic';
type C = { params: Promise<{ table: string }> };
const friendly = (m: string) => (/duplicate key.*slug/i.test(m) ? { slug: 'That web address is already used. Change it a little.' }
  : /duplicate key.*code/i.test(m) ? { code: 'That code already exists.' } : /duplicate key.*pin_prefix/i.test(m) ? { pin_prefix: 'There is already a rule for this PIN.' } : null);

async function setup(ctx: C) {
  const { table } = await ctx.params;
  const res = RESOURCES[table];
  if (!res) return { err: fail('Unknown section.', 404) };
  const a = await adminApi(res.area);
  if (a instanceof Response) return { err: a };
  return { table, res, a };
}

export const GET = handle(async (req, ctx: C) => {
  const s = await setup(ctx); if ('err' in s) return s.err;
  const u = new URL(req.url);
  const per = Math.min(200, Number(u.searchParams.get('per')) || 50), page = Math.max(0, Number(u.searchParams.get('page')) || 0);
  let q = db().from(s.table).select(s.res.select || '*', { count: 'exact' });
  const term = (u.searchParams.get('q') || '').trim().replace(/[%,()]/g, ' ');
  if (term && s.res.search) q = q.or(s.res.search.map((c) => `${c}.ilike.%${term}%`).join(','));
  for (const f of s.res.filters || []) { const v = u.searchParams.get(f); if (v) q = v === 'none' ? q.is(f, null) : q.eq(f, v); }
  for (const [c, asc] of s.res.order) q = q.order(c, { ascending: asc, nullsFirst: false });
  const { data, count, error } = await q.range(page * per, page * per + per - 1);
  if (error) return fail(error.message, 500);
  return ok({ rows: data, count });
});

export const POST = handle(async (req, ctx: C) => {
  const s = await setup(ctx); if ('err' in s) return s.err;
  if (s.res.readOnly) return fail('This list can’t be edited here.', 405);
  const b = await body(req);
  if (!b.id && s.res.noCreate) return fail('New items can’t be added here.', 405);
  const { row, errors } = clean(s.res, b);
  if (Object.keys(errors).length) return fail('Please check the highlighted fields.', 422, { fields: errors });
  if (!b.id && s.res.sortable && row.sort == null) {
    const { data: last } = await db().from(s.table).select('sort').order('sort', { ascending: false }).limit(1);
    row.sort = ((last?.[0] as any)?.sort ?? -1) + 1;
  }
  if (s.table === 'pages') row.updated_at = new Date().toISOString();
  const q = b.id ? db().from(s.table).update(row).eq('id', b.id).select().single() : db().from(s.table).insert(row).select().single();
  const { data, error } = await q;
  if (error) { const f = friendly(error.message); return f ? fail('Please check the highlighted fields.', 422, { fields: f }) : fail(error.message, 400); }
  return ok({ row: data });
});

/** Reorder: { ids: [...] } sets sort = position. */
export const PATCH = handle(async (req, ctx: C) => {
  const s = await setup(ctx); if ('err' in s) return s.err;
  if (!s.res.sortable) return fail('This list can’t be reordered.', 405);
  const b = await body(req);
  const ids: string[] = Array.isArray(b.ids) ? b.ids.slice(0, 500) : [];
  await Promise.all(ids.map((id, i) => db().from(s.table).update({ sort: i }).eq('id', id)));
  return ok({ ok: true });
});

export const DELETE = handle(async (req, ctx: C) => {
  const s = await setup(ctx); if ('err' in s) return s.err;
  if (s.res.readOnly) return fail('This list can’t be edited here.', 405);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return fail('Missing id.');
  const { error } = await db().from(s.table).delete().eq('id', id);
  if (error) return fail(error.message, 400);
  return ok({ ok: true });
});
