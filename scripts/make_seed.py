"""Builds supabase/seed.sql from the prototype catalogue. Run once; the output is committed."""
import json, re, sys
proto = sys.argv[1]
shop = json.loads(open(proto + '/products.js').read().split('\n')[0][len('window.SHOP_DEFAULT='):-1])
gal = json.loads(open(proto + '/media.js').read().split('\n')[0][len('/*GALLERY*/window.GALLERY_DEFAULT='):-1])
def q(v):
    if v is None: return 'null'
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float)): return str(v)
    if isinstance(v, list): return "array[" + ",".join(q(x) for x in v) + "]::text[]" if v else "'{}'::text[]"
    return "'" + str(v).replace("'", "''") + "'"
def img(p): return '/' + p if not p.startswith(('http', '/')) else p
out = ['-- Sample catalogue copied from the client prototype. Prices and ingredients marked [Confirm] need the owner\'s check.',
       'begin;']
cats = [('Laddus', 'laddus', 'Hand-rolled laddus made with jaggery, ghee and seeds.'),
        ('Pickles', 'pickles', 'Mangalorean pickles cured in small batches.'),
        ('Masalas', 'masalas', 'Spice blends roasted and ground at home.'),
        ('Snacks', 'snacks', 'Crunchy tea-time snacks.'),
        ('Seasonal', 'seasonal', 'Festival sweets and seasonal specials.')]
for i, (n, s, d) in enumerate(cats):
    first = next((p['img'][0] for p in shop if p['k'] == n), None)
    out.append(f"insert into categories (name, slug, description, image, sort) values ({q(n)},{q(s)},{q(d)},{q(img(first) if first else None)},{i}) on conflict (slug) do nothing;")
abbr = lambda s: re.sub(r'[^A-Z]', '', s.upper())[:4]
for i, p in enumerate(shop):
    slug = p['id']; cat = p['k'].lower()
    out.append(
        "insert into products (name, slug, category_id, short_desc, description, ingredients, storage, best_before, tag, images, best_seller, new_arrival, featured, sort) "
        f"select {q(p['n'])},{q(slug)},(select id from categories where slug={q(cat)}),{q(p['d'])},{q(p['long'])},{q(p['ing'])},"
        f"{q('Store in a cool, dry place in an airtight container. [Confirm]')},{q('Best before 30 days from packing. [Confirm]')},{q(p['tag'] or None)},"
        f"{q([img(x) for x in p['img']])},{q(p['best'])},{q(p['fresh'])},{q(p['best'])},{i} "
        f"where not exists (select 1 from products where slug={q(slug)});")
    for j, v in enumerate(p['v']):
        stock = {1: 25, 2: 3, 0: 0}[v['s']]
        sku = f"SHF-{abbr(p['n'])}-{v['size'].replace(' ', '').upper()}"
        out.append(f"insert into product_variants (product_id, label, sku, price, mrp, stock, sort) select id,{q(v['size'])},{q(sku)},{v['p']},{q(v['m'])},{stock},{j} from products where slug={q(slug)} "
                   f"and not exists (select 1 from product_variants pv join products pr on pr.id=pv.product_id where pr.slug={q(slug)} and pv.label={q(v['size'])});")
albums = [('Our Kitchen', 'our-kitchen'), ('Homemade Products', 'homemade-products'), ('Ingredients', 'ingredients'),
          ('Preparation', 'preparation'), ('Packaging', 'packaging'), ('Behind the Scenes', 'behind-the-scenes')]
for i, (n, s) in enumerate(albums):
    out.append(f"insert into gallery_albums (name, slug, sort) values ({q(n)},{q(s)},{i}) on conflict (slug) do nothing;")
amap = {'g-video': 'ingredients', 'g-coconut': 'homemade-products', 'g-spices': 'ingredients', 'g-seeds': 'preparation', 'g-sesame': 'packaging', 'g-cook': 'our-kitchen'}
out.append("do $$ begin if not exists (select 1 from gallery_items) then")
for i, g in enumerate(gal):
    out.append(f"  insert into gallery_items (album_id, type, url, poster, caption, alt, sort) values ((select id from gallery_albums where slug={q(amap.get(g['id'], 'our-kitchen'))}),{q(g['type'])},{q(img(g['src']))},{q(img(g['poster']) if g.get('poster') else None)},{q(g['cap'])},{q(g['alt'])},{i});")
out.append("end if; end $$;")
tests = [('Ananya R.', 'Bengaluru', 'The coconut laddus tasted exactly like my grandmother’s. Arrived well packed and fresh.'),
         ('Prakash S.', 'Mangaluru', 'The mango pickle is the real Mangalore taste. Already ordered a second jar.'),
         ('Meera K.', 'Pune', 'Sambar powder is fragrant and not too hot. Lovely homemade quality.')]
out.append("do $$ begin if not exists (select 1 from testimonials) then")
for i, (n, l, b) in enumerate(tests):
    out.append(f"  insert into testimonials (name, location, body, rating, verified, published, sort) values ({q(n + ' (sample)')},{q(l)},{q(b)},5,false,true,{i});")
out.append("end if; end $$;")
pages = [
 ('about', 'About us', "At Shetty's Homemade Foods, food is more than something we eat. It is a memory, a tradition and an expression of love.\n\nInspired by the warmth of home kitchens and the richness of traditional recipes, we prepare every product with care, using thoughtfully selected ingredients and authentic methods.\n\nOur goal is simple: to bring the goodness, comfort and flavour of homemade food into every home. Every bite tells a story of tradition, care and love."),
 ('faq', 'FAQ', "## How fresh are the products?\nEverything is made in small batches and packed within a few days of cooking.\n\n## Do you deliver across India?\nYes. Delivery charges and times depend on your PIN code and are shown at checkout.\n\n## Can I pay cash on delivery?\nCash on delivery is available for most PIN codes. Online payments by UPI, card and net banking are handled securely by Razorpay.\n\n## How do I track my order?\nUse the Track order page with your order number and phone number, or message us on WhatsApp."),
 ('privacy-policy', 'Privacy policy', "We collect only what we need to deliver your order: your name, phone number, email and address. We never sell your details.\n\nOnline payments are processed by Razorpay. We never see or store your card details.\n\n[Final policy text to be supplied by Shetty's Homemade Foods.]"),
 ('terms', 'Terms & conditions', "Prices are in Indian rupees and include applicable taxes. Products are made in small batches, so stock can run out.\n\n[Final terms to be supplied by Shetty's Homemade Foods.]"),
 ('shipping-policy', 'Shipping & delivery', "Orders are prepared fresh and dispatched within 2–3 days. Delivery charges, free-delivery limits and delivery times for your PIN code are shown at checkout.\n\n[Confirm delivery areas and charges.]"),
 ('refund-policy', 'Refund & cancellation', "Because our food is perishable, we cannot accept returns. If your order arrives damaged, message us on WhatsApp within 24 hours with a photo and we will replace it or refund you.\n\nYou can cancel an order before it is dispatched. Online payments are refunded to the original payment method within 5–7 working days.\n\n[Confirm final policy.]"),
]
for i, (s, t, b) in enumerate(pages):
    out.append(f"insert into pages (slug, title, body, sort) values ({q(s)},{q(t)},{q(b)},{i}) on conflict (slug) do nothing;")
out.append("insert into coupons (code, kind, value, min_order, max_discount) values ('HOMEMADE10','percent',10,0,200) on conflict (code) do nothing;")
out.append("insert into delivery_rules (label, pin_prefix, fee, eta, cod, sort) select 'Mangaluru (local)', '575', 0, 'Next day', true, 0 where not exists (select 1 from delivery_rules);")
out.append("insert into settings (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;")
out.append('commit;')
open(sys.argv[2], 'w').write('\n'.join(out) + '\n')
print('seed lines', len(out))
