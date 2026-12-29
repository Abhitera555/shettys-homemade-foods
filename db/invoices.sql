-- Invoices: one per order, numbered in strict sequence per Indian financial year (April to March),
-- e.g. SHF/26-27/0001. Each invoice keeps a frozen copy (data) of what it said when issued.
create table if not exists invoice_counters (
  fy text primary key,
  last int not null default 0
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders (id) on delete restrict,
  number text not null unique,
  fy text not null,
  seq int not null,
  kind text not null default 'invoice' check (kind in ('invoice','tax_invoice')),
  issued_at timestamptz not null default now(),
  data jsonb not null,
  unique (fy, seq)
);

-- GST details per product, used once the business registers for GST (empty until then)
alter table products add column if not exists hsn text;
alter table products add column if not exists gst_rate numeric(5,2);

-- Issues the invoice for an order exactly once and returns its number. Locks the order row so two
-- payment confirmations arriving together can't create two invoices or skip a number.
create or replace function issue_invoice(p_order uuid, p_fy text, p_prefix text, p_data jsonb)
returns text language plpgsql as $$
declare n int; num text;
begin
  perform 1 from orders where id = p_order for update;
  if not found then raise exception 'order not found'; end if;
  select i.number into num from invoices i where i.order_id = p_order;
  if num is not null then return num; end if;
  insert into invoice_counters (fy, last) values (p_fy, 1)
    on conflict (fy) do update set last = invoice_counters.last + 1
    returning last into n;
  num := p_prefix || '/' || p_fy || '/' || lpad(n::text, 4, '0');
  insert into invoices (order_id, number, fy, seq, kind, data, issued_at)
    values (p_order, num, p_fy, n, coalesce(p_data->>'kind', 'invoice'), p_data, coalesce((p_data->>'issued_at')::timestamptz, now()));
  return num;
end $$;
