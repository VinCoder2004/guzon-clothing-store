# P Retail Clothing Customer Storefront

Separate Vite + React + Tailwind CSS v4 customer-facing storefront. It connects to the same Supabase project as the existing P Retail Clothing Admin System, while customer identities remain separate from staff identities.

## Current storefront features

- Premium editorial fashion homepage and responsive product browsing.
- Live catalog adapter calls `public.storefront_list_catalog()`; it does not query private product or inventory tables directly.
- Customer sign-in and sign-up through Supabase Auth.
- Customer profile registration/linking through `public.storefront_register_customer()`.
- Existing staff identities in `user_staff` are rejected by the customer registration RPC and cannot use customer checkout.
- Customer profile lookup through `public.storefront_get_my_profile()`.
- Account-gated checkout calling `public.storefront_create_order()`.
- Database-calculated prices and stock validation; the browser sends only product IDs and quantities.
- Customer order history through `public.storefront_get_my_orders()`.
- Customer account data and order summaries are not fetched from raw tables in browser code.
- No service-role key, database password, staff sale RPC, or direct inventory write is used in the browser.

## Setup

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the browser-safe values for the same Supabase project used by the admin app. Then set:

```env
VITE_ENABLE_CATALOG_INTEGRATION=true
```

Restart the Vite dev server after editing `.env`.

## Required database migration

Run `P-Retail-Clothing-Customer-Integration.sql` in the intended P Retail Clothing Supabase project before enabling live integration. The migration uses organization ID `e0badcb9-f5c6-4a25-a3d4-3584303d3469` and adds customer Auth linkage plus storefront RPC functions.

The frontend calls these exact RPCs:

| RPC | Frontend purpose |
|---|---|
| `storefront_list_catalog` | Public-safe products/categories and in-stock flag |
| `storefront_register_customer` | Link the verified Auth identity to `customers` |
| `storefront_get_my_profile` | Retrieve only the current customer's profile |
| `storefront_create_order` | Validate current price/stock and create an order |
| `storefront_get_my_orders` | Retrieve only the current customer's order history |

The staff order listing RPC `storefront_staff_list_orders` is available for future Admin UI integration. It does not automatically add a new screen to the existing Admin System.

## Important behavior and limits

- The supplied clothing schema stores `size` and `color` as fields on each product row, not as a separate size-variant table. The storefront treats each product row/SKU as the sellable variant. If your products use a different variant model, extend the schema and RPC contract before launch.
- The catalog RPC returns only whether a product is in stock, not exact stock quantities.
- Checkout uses the database selling price and validates stock at submission time. The browser's displayed subtotal is only an estimate until the server returns the final total.
- The current checkout records payment as `pending` with method label `To be confirmed`. It does not process a payment or verify a payment gateway.
- The SQL order RPC reserves stock immediately. Staff must process or cancel pending web orders using an approved workflow. Confirm cancellation/refund behavior before production.
- A customer order is inserted into the existing `transactions`/`transaction_items`/`payments` tables. Verify that the existing Admin Sales page can display rows where `transactions.user_id` is NULL. The new `storefront_staff_list_orders()` RPC can be integrated into the Admin UI if the existing Sales screen does not show delivery snapshots/order details.
- Wishlist is currently session-local UI only; it is not persisted in Supabase.

## Safety checks before launch

1. Confirm the `.env` values point to the intended P Retail Clothing Supabase project.
2. Verify one anonymous catalog load and ensure only active P Retail products are returned.
3. Create a test customer account with email confirmation enabled; confirm it is linked to `customers.auth_user_id`.
4. Verify staff accounts are rejected by the customer registration/checkout flow.
5. Place a low-value test order using a test product; verify the transaction, items, payment-pending record, and stock deduction.
6. Confirm the order appears in the Admin System and test staff cancellation/restocking.
7. Test two customer accounts to ensure each can read only their own profile and orders.
8. Test inactive products, insufficient stock, repeated clicks, and concurrent checkouts.
9. Confirm the final payment, cancellation, fulfillment, returns, and privacy policies before going live.

No production payment gateway is configured by this frontend.
