-- Full policy pages for Razorpay activation and the Consumer Protection (E-Commerce) Rules.
-- {{tokens}} are filled from Admin → General settings / Shipping when the page is shown.
-- Only replaces pages that still have the original sample text (never overwrites the owner's edits).

with p(slug, title, body, sort) as (values
('terms', 'Terms & conditions', $md$These terms apply to every order placed on {{site}}. The website is run by **{{trading_as}}** ("we", "us"), {{address}}. By placing an order you agree to these terms.

## 1. About our products
- Everything we sell is homemade in small batches using traditional recipes. Colour, texture and size can vary slightly from batch to batch and from the photos.
- Ingredients, net quantity, storage instructions and best-before period are shown on each product page and on the pack. Please read them before ordering.
- **Allergens:** our kitchen uses sesame, seeds (pumpkin, sunflower, melon), dairy (ghee), mustard, gram flour and wheat (semolina). Any product may contain traces of these. If you have a food allergy, contact us before ordering.
- Food business licence: FSSAI Lic. No. {{fssai}}.

## 2. Prices and payment
- All prices are in Indian rupees (₹) and include applicable taxes. Delivery charges, if any, are shown at checkout before you pay.
- We accept UPI, debit and credit cards, net banking and wallets through our payment partner Razorpay, and cash on delivery where available. We never see or store your card details.
- If a price on the website is wrong because of an obvious error, we will tell you before dispatch and you may cancel for a full refund.

## 3. Orders
- Your order is confirmed when you receive an order number on screen (and on WhatsApp/email where provided).
- Because we cook in small batches, an item can occasionally run out after you order. If that happens we will contact you and refund the unavailable item in full.
- We may refuse or cancel orders that look fraudulent, are for resale in bulk without agreement, or have an incomplete address. Any amount paid is refunded in full.

## 4. Delivery
Delivery areas, charges and timelines are explained in our [Shipping & delivery policy](/shipping-policy).

## 5. Cancellations, returns and refunds
See our [Refund & cancellation policy](/refund-policy). In short: you can cancel before dispatch for a full refund; because food is perishable we can’t take returns, but damaged, wrong or missing items are replaced or refunded.

## 6. Your account of the order
Please give a correct name, mobile number and address. We are not responsible for delays or non-delivery caused by incorrect details.

## 7. Website content
All text, photos and logos on this website belong to {{name}} and may not be copied without permission.

## 8. Limitation of liability
We are responsible for the products we sell as required by Indian law. We are not liable for indirect losses, or for problems caused by storing products differently from the instructions on the pack or consuming them after the best-before date.

## 9. Grievances
Contact our grievance officer, **{{grievance_name}}** ({{grievance_designation}}), at {{grievance_email}} or {{grievance_phone}}. We acknowledge complaints within 48 hours and resolve them within one month.

## 10. Governing law
These terms are governed by the laws of India. Courts at {{jurisdiction}} have jurisdiction.

## 11. Contact
{{legal_name}}, {{address}} · Phone/WhatsApp {{phone}} · {{email}}. We may update these terms; the date at the top shows the latest version.$md$, 3),

('privacy-policy', 'Privacy policy', $md$This policy explains how **{{trading_as}}** ("we") collects and uses your personal data when you use {{site}}, in line with the Digital Personal Data Protection Act, 2023 and other Indian law.

## What we collect
- **Order details:** your name, mobile number, email (optional), delivery address and order history.
- **Messages:** what you send us through the contact form, WhatsApp, phone or email.
- **Newsletter:** your email address, only if you subscribe.
- **Payments:** online payments are handled by Razorpay. We receive the payment status and a reference number, never your card, UPI PIN or bank login.
- **Technical data:** basic logs our hosting provider keeps for security (such as IP address and browser type). Your cart is saved in your own browser so it’s still there when you come back.

## Why we use it
To prepare and deliver your order, update you about it (including on WhatsApp), handle refunds and complaints, prevent fraud, keep legally required records (such as tax and food-safety records) and, if you subscribed, send occasional updates. We do not sell or rent your data, and we don’t use advertising trackers.

## Who we share it with
Only with those who help us run the shop, and only what they need: delivery partners (name, phone, address), Razorpay (payments), and our hosting and database providers (Vercel and Supabase) who store the data securely for us. We may share data if the law requires it.

## How long we keep it
Order and invoice records are kept for up to 8 years for tax and accounting law. Messages and newsletter details are kept until you ask us to delete them or unsubscribe.

## Your rights
You can ask to see, correct or delete your personal data, or withdraw consent for messages, by writing to {{grievance_email}}. Some order records must be kept by law even after a deletion request.

## Security
Data is sent over encrypted connections (HTTPS) and stored with access limited to authorised staff.

## Children
Orders should be placed by adults (18+). We don’t knowingly collect data from children.

## Contact and grievances
Grievance officer: **{{grievance_name}}** ({{grievance_designation}}), {{grievance_email}}, {{grievance_phone}}. {{legal_name}}, {{address}}.$md$, 2),

('refund-policy', 'Refund & cancellation', $md$We want every order from **{{name}}** to reach you fresh and in perfect condition. Because our products are homemade food, these are the rules for cancellations, returns and refunds.

## Cancelling an order
- **Before dispatch:** message us on WhatsApp ({{whatsapp}}) or email {{email}} with your order number. We cancel it and refund the full amount, including delivery charges.
- **After dispatch:** orders can’t be cancelled once they have been handed to the courier, because the food can’t be resold.
- **If we cancel:** if an item runs out or we can’t deliver to your PIN code, we cancel that item or order and refund you in full.

## Returns
Food can’t be returned for reasons of taste or change of mind, for hygiene and food-safety reasons.

## Damaged, wrong or missing items
- Tell us within **48 hours of delivery** on WhatsApp or email, with your order number and photos of the pack and product (an unboxing video helps).
- After checking, we will **replace** the item or give a **full refund** for it, at your choice. You don’t need to send the food back.
- Please check the seal when the parcel arrives. If the box is badly damaged, you may refuse it and tell us.

## Quality concerns
If a product seems spoiled before its best-before date and was stored as instructed, contact us within the best-before period. We will replace or refund it.

## How refunds are paid
- **Online payments** (UPI, card, net banking, wallet): refunded to the same payment method through Razorpay. Once we approve the refund it usually reaches you in **5–7 working days**, depending on your bank.
- **Cash on delivery:** refunded by UPI or bank transfer within **5–7 working days** of approval. We’ll ask for your UPI ID or bank details.
- **Failed payments:** if money was taken but the order failed, it is reversed automatically by your bank, usually within 5–7 working days. If not, contact us.

## Contact
{{legal_name}} · {{address}} · {{phone}} · {{email}}. Unresolved? Contact our grievance officer, {{grievance_name}}, at {{grievance_email}}.$md$, 5),

('shipping-policy', 'Shipping & delivery', $md$**{{name}}** ships homemade food across India from {{address}}.

## Preparation and dispatch
{{prep}} Orders are packed in sealed, food-safe packaging and dispatched on working days (Monday to Saturday, except public holidays).

## Delivery time
- Usual delivery time: **{{eta}}** after dispatch, depending on your location. Your expected delivery time is shown at checkout once you enter your PIN code.
- Remote areas can take longer. Festival seasons and weather can cause courier delays; we’ll keep you posted.

## Delivery charges
- Standard delivery: **₹{{fee}}** per order.
- **Free delivery** on orders above **₹{{free_above}}** (after discounts).
- Some areas have special rates (for example free local delivery); the exact charge is always shown at checkout before you pay.

## Where we deliver
Across India by courier, subject to serviceability. If we can’t deliver to your PIN code, checkout will tell you. Cash on delivery is available in most areas for orders up to {{cod_max}}.

## Tracking
Once dispatched, we send tracking details on WhatsApp. You can also check your order any time on the [Track your order](/track) page with your order number and mobile number.

## Failed delivery
Please give a complete address and a reachable mobile number. If a parcel is returned because of a wrong address or because nobody was available, we can re-send it after you pay the delivery charge again. Because food is perishable, returned parcels can’t always be refunded.

## Shipping outside India
We currently deliver only within India.

## Questions
WhatsApp {{whatsapp}} · {{email}} · {{hours}}.$md$, 4),

('faq', 'FAQ', $md$## How fresh are the products?
Everything is made in small batches and packed within a few days of cooking. The best-before period is on each product page and pack.

## Do you deliver across India?
Yes. Delivery charges and times depend on your PIN code and are shown at checkout. Orders above ₹{{free_above}} ship free.

## How can I pay?
UPI (Google Pay, PhonePe, Paytm), cards, net banking and wallets through Razorpay, or cash on delivery in most areas.

## Can I cancel my order?
Yes, before it is dispatched, for a full refund. See our [Refund & cancellation policy](/refund-policy).

## My order arrived damaged. What do I do?
Send us photos on WhatsApp within 48 hours of delivery. We’ll replace it or refund you.

## Do your products contain allergens?
Our kitchen uses sesame, seeds, dairy (ghee), mustard, gram flour and wheat (semolina), so any product may contain traces of these. Check the ingredients on each product and contact us if you have an allergy.

## How do I track my order?
Use the [Track your order](/track) page with your order number and mobile number, or message us on WhatsApp.

## Do you take bulk or festival orders?
Yes. Send us a message from the [Contact page](/contact) with what you need and the date.$md$, 1)
)
update pages set title = p.title, body = p.body, updated_at = now(), published = true, in_footer = true, sort = p.sort
from p where pages.slug = p.slug and pages.updated_at < '2026-11-28';

update pages set body = body || $md$

## Who we are
{{name}} is run by **{{legal_name}}** from {{address}}. We make laddus, Mangalorean pickles, masalas, snacks and festival sweets in our own kitchen and sell them directly to customers across India through this website and WhatsApp.

FSSAI Lic. No. {{fssai}} · Phone/WhatsApp {{phone}} · {{email}}$md$, updated_at = now()
where slug = 'about' and body not like '%## Who we are%';
