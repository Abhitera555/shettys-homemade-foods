# Shetty's Homemade Foods — online store

The full website and admin panel for Shetty's Homemade Foods: shop, cart, checkout with Razorpay and cash on delivery, order tracking, and an admin panel to run everything without a developer.

The clickable prototype shown to the client stays separate at https://shettys-homemade-foods-prototype.vercel.app (it uses sample data in the browser only).

## What's inside

| Part | Where |
| --- | --- |
| Customer site (home, shop, product, cart, checkout, order tracking, gallery, contact, CMS pages) | `app/(site)` |
| Admin panel (`/admin`) | `app/admin` |
| Server APIs (checkout, payments, webhook, admin) | `app/api` |
| Database schema, sample data, policy texts | `db/schema.sql`, `db/seed.sql`, `db/policies.sql` |
| Database layer and read cache | `lib/db.ts`, `lib/pgq.ts`, `lib/cache.ts` |
| Business rules: prices, coupons, delivery, stock | `lib/pricing.ts`, `lib/orders.ts` |

Stack: Next.js 15 (App Router, TypeScript), Neon Postgres, Vercel Blob (photos/videos), Razorpay, Vercel.

## Security model

- The browser never talks to the database: only the server connects, with `DATABASE_URL`. Every value is sent as a bound parameter.
- Prices, stock, coupons and delivery charges are always recalculated on the server at checkout.
- Online payments are confirmed only after the Razorpay signature is checked, and again by the webhook if the customer closes the browser.
- The same checkout can't create two orders (idempotency key); a payment can't be recorded twice (`dedupe_key`).
- Admin passwords are stored as scrypt hashes; the session is an httpOnly cookie signed with `SESSION_SECRET`. Changing a password signs out other devices. Roles: owner, product manager, order manager, content manager.
- Sign-in, checkout, contact and tracking are rate-limited.
- Card details never reach this site.

## Invoices

- One invoice per order, numbered `SHF/<FY>/0001` per Indian financial year (April–March), issued by `issue_invoice()` in the database (no gaps, no duplicates).
- Issued when: cash on delivery → order placed; Razorpay → payment confirmed; PhonePe / Google Pay → admin taps "Payment received".
- Each invoice stores a frozen copy of its details (`invoices.data`), so later changes to prices or business details don't alter it.
- Customer: order page → View / Download PDF (`/order/<no>/invoice?t=<token>`, `/api/invoice/<no>?t=<token>&dl=1`). Admin: order page → Invoice, Download PDF, WhatsApp invoice, Copy invoice link.
- PDF: `lib/invoicePdf.tsx` (@react-pdf/renderer, Fira Sans for the ₹ sign).
- FSSAI and GSTIN come from Admin → General settings. With a GSTIN, new invoices become Tax Invoices with HSN codes and a CGST/SGST or IGST summary from each product's GST rate.

## Read cache

Public pages read products, categories, gallery, testimonials, policy pages, banners and settings through a cache (`lib/cache.ts`).
The first visitor after a change reads the database; later visitors get the cached copy until an admin saves that module again.
Clearing is automatic: every write to a module's tables (in `lib/pgq.ts`) clears that module. Order stock changes clear the product cache.
Orders, payments, order tracking, checkout prices, coupons and delivery charges are **never** cached.
Admin → Dashboard → "Refresh website" clears everything (only needed after editing the database directly).

## Setting up

1. **Neon**: create a project and copy its pooled connection string.
2. **Vercel Blob**: Vercel → Storage → create a Blob store and connect it to this project (adds `BLOB_READ_WRITE_TOKEN`).
3. **Vercel environment variables** (see `.env.example`):
   - `DATABASE_URL` (Neon), `SESSION_SECRET` (long random string), `BLOB_READ_WRITE_TOKEN`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (start with `rzp_test_` keys)
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://shettys-homemade-foods.vercel.app`)
   - `ADMIN_SETUP_CODE`: long random string, used to create the owner account and to reset a forgotten password
4. **Database**: run `db/schema.sql`, then `db/seed.sql` and `db/policies.sql` in the Neon SQL editor.
5. **Redeploy**, then open `/admin/setup`, enter the setup code and create the owner account. Afterwards the same page resets a forgotten password.
6. **Razorpay webhook**: Razorpay Dashboard → Settings → Webhooks → add `https://<site>/api/payments/webhook` with the same secret as `RAZORPAY_WEBHOOK_SECRET`, events `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`.

## Going live

- Replace the test Razorpay keys with live keys after KYC approval.
- Replace sample text marked `[Confirm]` in products and policies.
- Remove the “(sample)” testimonials in Admin → Testimonials and add real ones.
- Point the client's domain at the Vercel project and update `NEXT_PUBLIC_SITE_URL`.

## Testing payments (test mode)

UPI ID `success@razorpay` succeeds, `failure@razorpay` fails. Test cards are listed in Razorpay's docs. No real money moves in test mode.
