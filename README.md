# Shetty's Homemade Foods — online store

The full website and admin panel for Shetty's Homemade Foods: shop, cart, checkout with Razorpay and cash on delivery, order tracking, and an admin panel to run everything without a developer.

The clickable prototype shown to the client stays separate at https://shettys-homemade-foods-prototype.vercel.app (it uses sample data in the browser only).

## What's inside

| Part | Where |
| --- | --- |
| Customer site (home, shop, product, cart, checkout, order tracking, gallery, contact, CMS pages) | `app/(site)` |
| Admin panel (`/admin`) | `app/admin` |
| Server APIs (checkout, payments, webhook, admin) | `app/api` |
| Database schema and sample data | `supabase/migrations/0001_init.sql`, `supabase/seed.sql` |
| Business rules: prices, coupons, delivery, stock | `lib/pricing.ts`, `lib/orders.ts` |

Stack: Next.js 15 (App Router, TypeScript), Supabase (Postgres, Auth, Storage), Razorpay, Vercel.

## Security model

- Every table has Row Level Security switched on with no public policies. The browser never talks to the database; the server uses the service-role key.
- Prices, stock, coupons and delivery charges are always recalculated on the server at checkout.
- Online payments are confirmed only after the Razorpay signature is checked, and again by the webhook if the customer closes the browser.
- The same checkout can't create two orders (idempotency key); a payment can't be recorded twice (`dedupe_key`).
- Admins sign in with Supabase Auth. Roles: owner, product manager, order manager, content manager.
- Sign-in, checkout, contact and tracking are rate-limited.
- Card details never reach this site.

## Setting up

1. **Supabase**: create a project, then run `supabase/migrations/0001_init.sql` and `supabase/seed.sql` in the SQL editor (in that order).
2. **Vercel environment variables** (see `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (start with `rzp_test_` keys)
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://shettys-homemade-foods.vercel.app`)
   - `ADMIN_SETUP_CODE`: any long random string, used once to create the owner account
3. **Redeploy**, then open `/admin/setup`, enter the setup code and create the owner account. The setup page switches itself off afterwards.
4. **Razorpay webhook**: Razorpay Dashboard → Settings → Webhooks → add `https://<site>/api/payments/webhook` with the same secret as `RAZORPAY_WEBHOOK_SECRET`, events `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`.
5. **Supabase Auth → URL configuration**: set the Site URL to the live address so password-reset emails link back correctly.

## Going live

- Replace the test Razorpay keys with live keys after KYC approval.
- Replace sample text marked `[Confirm]` in products and policies.
- Remove the “(sample)” testimonials in Admin → Testimonials and add real ones.
- Point the client's domain at the Vercel project and update `NEXT_PUBLIC_SITE_URL`.

## Testing payments (test mode)

UPI ID `success@razorpay` succeeds, `failure@razorpay` fails. Test cards are listed in Razorpay's docs. No real money moves in test mode.
