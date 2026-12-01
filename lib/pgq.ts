/**
 * A small query builder over Postgres (Neon) with the same chainable API the app used with
 * supabase-js: db().from('t').select('*, rel:table(cols)').eq(...).order(...).single() etc.
 * Every value is sent as a bound parameter; table and column names are checked against a strict
 * pattern. Results are built with json_agg, so numbers, arrays and timestamps come back exactly
 * as PostgREST returned them.
 */

export type Exec = (text: string, params: unknown[]) => Promise<any[]>;
/** Called after every successful write, with the table name (or 'rpc:<fn>'). Used to clear caches. */
export type OnWrite = (target: string) => void;
export type Result<T = any> = { data: T; error: { message: string; code?: string } | null; count?: number | null };

const IDENT = /^[a-z_][a-z0-9_]*$/;
function id(name: string) {
  if (!IDENT.test(name)) throw new Error(`Bad identifier: ${name}`);
  return `"${name}"`;
}

/** Foreign keys used by embedded selects. to-one: fk column lives on the source table. */
const TO_ONE: Record<string, Record<string, string>> = {
  products: { categories: 'category_id' },
  gallery_items: { gallery_albums: 'album_id' },
  product_variants: { products: 'product_id' },
  order_items: { orders: 'order_id', products: 'product_id', product_variants: 'variant_id' },
  order_events: { orders: 'order_id' },
  payment_transactions: { orders: 'order_id' },
  customer_addresses: { customers: 'customer_id' },
  orders: { customers: 'customer_id' },
};
/** to-many: fk column lives on the target table and points at source.id. */
const TO_MANY: Record<string, Record<string, string>> = {
  orders: { order_items: 'order_id', order_events: 'order_id', payment_transactions: 'order_id' },
  products: { product_variants: 'product_id', order_items: 'product_id' },
  customers: { orders: 'customer_id', customer_addresses: 'customer_id' },
  categories: { products: 'category_id' },
  gallery_albums: { gallery_items: 'album_id' },
};
/** Default order of embedded lists (PostgREST leaves it to the planner; we keep it stable). */
const MANY_ORDER: Record<string, string> = {
  product_variants: '"sort", "price"',
  order_items: '"name"',
  order_events: '"created_at"',
  payment_transactions: '"created_at"',
  orders: '"created_at" desc',
  customer_addresses: '"created_at" desc',
  products: '"sort"',
  gallery_items: '"sort"',
};
const PK: Record<string, string> = { admin_users: 'user_id' };

/** Split on commas that are not inside parentheses. */
function splitTop(s: string) {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

function colList(cols: string, alias: string) {
  return splitTop(cols).map((c) => (c === '*' ? `${alias}.*` : `${alias}.${id(c)}`)).join(', ');
}

type Built = { cols: string; inner: string[]; ones: Record<string, { target: string; fk: string }> };

function buildSelect(table: string, sel: string): Built {
  const parts = splitTop(sel || '*');
  const cols: string[] = []; const inner: string[] = []; const ones: Built['ones'] = {};
  let n = 0;
  for (const p of parts) {
    const m = p.match(/^(?:([a-z_][a-z0-9_]*):)?([a-z_][a-z0-9_]*)(!inner)?\((.*)\)$/s);
    if (!m) { cols.push(p === '*' ? 't0.*' : `t0.${id(p)}`); continue; }
    const [, aliasName, target, isInner, sub] = m;
    const name = aliasName || target;
    const e = `e${++n}`;
    const one = TO_ONE[table]?.[target];
    const many = TO_MANY[table]?.[target];
    if (one) {
      ones[name] = { target, fk: one };
      cols.push(`(select row_to_json(${e}x) from (select ${colList(sub, e)} from ${id(target)} ${e} where ${e}."id" = t0.${id(one)}) ${e}x) as ${id(name)}`);
      if (isInner) inner.push(`exists (select 1 from ${id(target)} ${e}i where ${e}i."id" = t0.${id(one)})`);
    } else if (many) {
      const ord = MANY_ORDER[target] ? ` order by ${MANY_ORDER[target].split(', ').map((c) => `${e}.${c}`).join(', ')}` : '';
      cols.push(`(select coalesce(json_agg(${e}x), '[]'::json) from (select ${colList(sub, e)} from ${id(target)} ${e} where ${e}.${id(many)} = t0."id"${ord}) ${e}x) as ${id(name)}`);
      if (isInner) inner.push(`exists (select 1 from ${id(target)} ${e}i where ${e}i.${id(many)} = t0."id")`);
    } else throw new Error(`No relation ${table} → ${target}`);
  }
  return { cols: cols.join(', '), inner, ones };
}

type Op = 'select' | 'insert' | 'update' | 'upsert' | 'delete';

export class Query<T = any> implements PromiseLike<Result<T>> {
  private op: Op = 'select';
  private sel: string | null = null;
  private returning = false;
  private countMode: 'exact' | null = null;
  private head = false;
  private where: string[] = [];
  private params: unknown[] = [];
  private orders: string[] = [];
  private lim: number | null = null;
  private off: number | null = null;
  private mode: 'many' | 'single' | 'maybe' = 'many';
  private payload: any = null;
  private conflict: string | null = null;
  private ignoreDup = false;

  constructor(private exec: Exec, private table: string, private onWrite?: OnWrite) { id(table); }

  private p(v: unknown) { this.params.push(v); return `$${this.params.length}`; }

  select(cols = '*', opts: { count?: 'exact'; head?: boolean } = {}) {
    if (this.op === 'select') { this.sel = cols; this.countMode = opts.count || null; this.head = !!opts.head; }
    else { this.returning = true; this.sel = cols; }
    return this;
  }
  insert(rows: any) { this.op = 'insert'; this.payload = rows; return this; }
  upsert(rows: any, opts: { onConflict?: string; ignoreDuplicates?: boolean } = {}) {
    this.op = 'upsert'; this.payload = rows; this.conflict = opts.onConflict || null; this.ignoreDup = !!opts.ignoreDuplicates; return this;
  }
  update(vals: any) { this.op = 'update'; this.payload = vals; return this; }
  delete() { this.op = 'delete'; return this; }

  /** "col" → t0."col"; "embed.col" (a to-one embed in the select) → that row's column. */
  private ref(col: string) {
    const m = col.match(/^([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)$/);
    return m ? `{{${m[1]}.${m[2]}}}` : `t0.${id(col)}`;
  }
  private cmp(col: string, op: string, v: unknown) { this.where.push(`${this.ref(col)} ${op} ${this.p(v)}`); return this; }
  eq(col: string, v: unknown) { return v === null ? this.is(col, null) : this.cmp(col, '=', v); }
  neq(col: string, v: unknown) { return this.cmp(col, '<>', v); }
  gt(col: string, v: unknown) { return this.cmp(col, '>', v); }
  gte(col: string, v: unknown) { return this.cmp(col, '>=', v); }
  lt(col: string, v: unknown) { return this.cmp(col, '<', v); }
  lte(col: string, v: unknown) { return this.cmp(col, '<=', v); }
  like(col: string, v: string) { return this.cmp(col, 'like', v); }
  ilike(col: string, v: string) { return this.cmp(col, 'ilike', v); }
  in(col: string, vals: unknown[]) {
    this.where.push(`${this.ref(col)}::text = any(array(select json_array_elements_text(${this.p(JSON.stringify(vals || []))}::json)))`); return this;
  }
  contains(col: string, vals: unknown[]) {
    this.where.push(`t0.${id(col)}::text[] @> array(select json_array_elements_text(${this.p(JSON.stringify(vals || []))}::json))`); return this;
  }
  is(col: string, v: null | boolean) {
    this.where.push(`${this.ref(col)} is ${v === null ? 'null' : v ? 'true' : 'false'}`); return this;
  }
  match(obj: Record<string, unknown>) { for (const [k, v] of Object.entries(obj)) this.eq(k, v); return this; }
  /** PostgREST-style "col.op.value,col.op.value" joined by OR. */
  or(expr: string) {
    const ops: Record<string, string> = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=', like: 'like', ilike: 'ilike' };
    const parts = expr.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = s.match(/^([a-z_][a-z0-9_]*)\.([a-z]+)\.(.*)$/s);
      if (!m) throw new Error(`Bad or() filter: ${s}`);
      const [, c, o, raw] = m;
      if (o === 'is') return `t0.${id(c)} is ${raw === 'null' ? 'null' : raw === 'true' ? 'true' : 'false'}`;
      if (!ops[o]) throw new Error(`Unsupported or() operator: ${o}`);
      const v = o.endsWith('like') ? raw.replace(/\*/g, '%') : raw;
      return `t0.${id(c)}::text ${ops[o]} ${this.p(v)}`;
    });
    if (parts.length) this.where.push(`(${parts.join(' or ')})`);
    return this;
  }
  order(col: string, opts: { ascending?: boolean; nullsFirst?: boolean } = {}) {
    const asc = opts.ascending !== false;
    let s = `t0.${id(col)} ${asc ? 'asc' : 'desc'}`;
    if (opts.nullsFirst === true) s += ' nulls first';
    if (opts.nullsFirst === false) s += ' nulls last';
    this.orders.push(s); return this;
  }
  limit(n: number) { this.lim = Math.max(0, Math.floor(n)); return this; }
  range(from: number, to: number) { this.off = Math.max(0, from); this.lim = Math.max(0, to - from + 1); return this; }
  single() { this.mode = 'single'; return this; }
  maybeSingle() { this.mode = 'maybe'; return this; }

  private whereSql(extra: string[] = []) {
    const w = [...this.where, ...extra];
    return w.length ? ` where ${w.join(' and ')}` : '';
  }

  private rows(): any[] { return Array.isArray(this.payload) ? this.payload : [this.payload]; }

  /** The SQL and parameters this query will run (also used by the local tests). */
  compile(): { text: string; params: unknown[]; countText?: string } {
    const t = id(this.table);
    if (this.op === 'select') {
      const b = buildSelect(this.table, this.sel || '*');
      const w = this.whereSql(b.inner).replace(/\{\{([a-z_0-9]+)\.([a-z_0-9]+)\}\}/g, (_m, alias: string, c: string) => {
        const e = b.ones[alias];
        if (!e) throw new Error(`Filter on ${alias}.${c} needs ${alias} in the select`);
        return `(select f.${id(c)} from ${id(e.target)} f where f."id" = t0.${id(e.fk)})`;
      });
      const ord = this.orders.length ? ` order by ${this.orders.join(', ')}` : '';
      const lim = this.lim !== null ? ` limit ${this.lim}` : '';
      const off = this.off !== null ? ` offset ${this.off}` : '';
      const text = `select coalesce(json_agg(r), '[]'::json) as data from (select ${b.cols} from ${t} t0${w}${ord}${lim}${off}) r`;
      const countText = this.countMode ? `select count(*)::int as n from ${t} t0${w}` : undefined;
      return { text, params: this.params, countText };
    }
    const ret = this.returning ? ` returning ${colList(this.sel || '*', 't0')}` : '';
    const wrap = (sql: string) => this.returning
      ? `with m as (${sql}) select coalesce(json_agg(m), '[]'::json) as data from m`
      : `${sql}`;
    if (this.op === 'delete') return { text: wrap(`delete from ${t} as t0${this.whereSql()}${ret}`), params: this.params };
    if (this.op === 'update') {
      const keys = Object.keys(this.payload || {}).filter((k) => this.payload[k] !== undefined);
      if (!keys.length) throw new Error('Nothing to update');
      const pv = this.p(JSON.stringify(this.payload));
      const set = keys.map((k) => `${id(k)} = r.${id(k)}`).join(', ');
      return { text: wrap(`update ${t} as t0 set ${set} from (select * from json_populate_record(null::${t}, ${pv}::json)) r${this.whereSql()}${ret}`), params: this.params };
    }
    // insert / upsert
    const rows = this.rows().map((r) => Object.fromEntries(Object.entries(r || {}).filter(([, v]) => v !== undefined)));
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    keys.forEach(id);
    const pv = this.p(JSON.stringify(rows));
    const cl = keys.map(id).join(', ');
    let sql = `insert into ${t} as t0 (${cl}) select ${cl} from json_populate_recordset(null::${t}, ${pv}::json)`;
    if (this.op === 'upsert') {
      const target = (this.conflict || PK[this.table] || 'id').split(',').map((c) => id(c.trim()));
      const upd = keys.filter((k) => !target.includes(`"${k}"`));
      sql += ` on conflict (${target.join(', ')}) do ${this.ignoreDup || !upd.length ? 'nothing' : 'update set ' + upd.map((k) => `${id(k)} = excluded.${id(k)}`).join(', ')}`;
    }
    return { text: wrap(sql + ret), params: this.params };
  }

  async run(): Promise<Result<T>> {
    try {
      if ((this.op === 'insert' || this.op === 'upsert') && !this.rows().filter(Boolean).length) {
        return { data: (this.returning ? (this.mode === 'many' ? [] : null) : null) as any, error: null, count: null };
      }
      const c = this.compile();
      let count: number | null = null;
      if (c.countText) {
        const cr = await this.exec(c.countText, c.params);
        count = Number(cr[0]?.n ?? 0);
        if (this.head) return { data: null as any, error: null, count };
      }
      const rows = await this.exec(c.text, c.params);
      if (this.op !== 'select') { try { this.onWrite?.(this.table); } catch { /* cache clearing must never break a write */ } }
      if (this.op !== 'select' && !this.returning) return { data: null as any, error: null, count };
      let data: any = rows[0]?.data ?? [];
      if (typeof data === 'string') data = JSON.parse(data);
      if (this.mode !== 'many') {
        if (data.length > 1) return { data: null as any, error: { message: 'More than one row returned', code: 'PGRST116' }, count };
        if (!data.length) return this.mode === 'single'
          ? { data: null as any, error: { message: 'No rows found', code: 'PGRST116' }, count }
          : { data: null as any, error: null, count };
        data = data[0];
      }
      return { data, error: null, count };
    } catch (e: any) {
      return { data: null as any, error: { message: e?.message || String(e), code: e?.code }, count: null };
    }
  }

  then<A = Result<T>, B = never>(ok?: ((v: Result<T>) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    return this.run().then(ok, bad);
  }
}

export function client(exec: Exec, onWrite?: OnWrite) {
  return {
    from: <T = any>(table: string) => new Query<T>(exec, table, onWrite),
    async rpc(fn: string, args: Record<string, unknown> = {}): Promise<Result> {
      try {
        const keys = Object.keys(args); keys.forEach(id);
        const text = `select ${id(fn)}(${keys.map((k, i) => `${id(k)} => $${i + 1}`).join(', ')}) as data`;
        const rows = await exec(text, keys.map((k) => args[k]));
        try { onWrite?.('rpc:' + fn); } catch { /* ignore */ }
        return { data: rows[0]?.data ?? null, error: null };
      } catch (e: any) {
        return { data: null, error: { message: e?.message || String(e), code: e?.code } };
      }
    },
    /** Raw SQL with bound parameters, for the few places that need it. */
    sql: (text: string, params: unknown[] = []) => exec(text, params),
  };
}
export type DB = ReturnType<typeof client>;
