# P Retail Clothing Customer Storefront — Current Integration Plan

## Confirmed architecture

- Separate customer-facing Vite + React app; the admin app remains separate and unchanged.
- Shared Supabase project and PostgreSQL database for P Retail Clothing.
- Shared Supabase Auth service, but separate identity mapping: staff identities belong in `user_staff`; customer identities are linked through `customers.auth_user_id`.
- Confirmed organization: `P Retail Clothing` (`e0badcb9-f5c6-4a25-a3d4-3584303d3469`).
- Browser uses only the project URL and publishable/anon key. No service-role key or database password is included.

## Database migration

The additive migration is `P-Retail-Clothing-Customer-Integration.sql`. It was prepared against the supplied schema and the user reports that it executed successfully.

It adds:

- `customers.auth_user_id` referencing `auth.users(id)` and a partial unique index.
- `storefront_order_details` to keep a snapshot of recipient/delivery details for each web order.
- `storefront_list_catalog()`
- `storefront_register_customer(text, text, text)`
- `storefront_get_my_profile()`
- `storefront_create_order(jsonb, text, text, text, text, text)`
- `storefront_get_my_orders()`
- `storefront_staff_list_orders()`

The existing staff functions such as `create_clothing_sale`, `cancel_clothing_sale`, and `record_clothing_payment` remain staff-specific and are not reused by customer frontend code.

## Frontend RPC contract

| RPC | Use |
|---|---|
| `storefront_list_catalog` | Fetch active catalog fields and a boolean in-stock indicator. |
| `storefront_register_customer` | Create/link the current verified Auth user to a customer profile. |
| `storefront_get_my_profile` | Return only the signed-in customer's profile. |
| `storefront_create_order` | Validate current prices and stock, create transaction lines, reserve stock, and leave payment pending. |
| `storefront_get_my_orders` | Return only the current customer's orders and delivery snapshot. |

The updated frontend now calls these RPCs directly. It does not read raw inventory/customer/transaction tables for customer operations.

## Existing data model considerations

- Product `size` and `color` are scalar text fields on each `products` row. The frontend treats each product row/SKU as the selected purchasable variant. The Admin product form saves one `size` value per product row.
- Inventory quantity is not exposed in the public catalog response; the storefront receives only `in_stock`.
- The order function calculates the total from database product prices and validates stock again during checkout. It ignores browser-supplied prices and discounts.
- The order function sets `transactions.user_id` to NULL because the customer is not staff; `transactions.customer_id` identifies the customer. That column is nullable in the supplied schema.
- The payment record uses status `pending` and method label `To be confirmed`. No payment is collected by the frontend.
- Stock is deducted/reserved when the customer order is placed. A staff cancellation/refund workflow must be tested to confirm appropriate restocking.

## Remaining admin-side integration / verification

The migration's `storefront_staff_list_orders()` RPC makes storefront orders and delivery details available to active staff in the P Retail organization, but it does not automatically add a dedicated Admin UI screen.

The supplied Admin app currently queries `transactions` directly in its Sales / Orders page. In the RLS export provided, no `transactions` policy was visible, although RLS is enabled on that table. Confirm its current policies and verify that staff can see a customer-created transaction where `user_id IS NULL`. If the existing Sales page cannot see it, add a narrowly scoped staff SELECT policy or update the Admin page to call `storefront_staff_list_orders()`; do not weaken customer policies or expose other organizations.

Also verify that the existing Sales / Orders screen can display the `storefront_order_details` delivery fields. If not, add an explicit web-order detail view in the Admin app.

## Required test sequence

1. Configure `.env` with the same Supabase URL and browser-safe publishable/anon key used by Admin.
2. Set `VITE_ENABLE_CATALOG_INTEGRATION=true` and restart Vite.
3. Confirm only active P Retail products appear. The app fails closed rather than substituting demo products if the live RPC fails.
4. Create a new test customer account with email verification enabled; confirm the customer row is linked to `auth_user_id`.
5. Attempt customer registration with a staff Auth identity; confirm the database rejects it.
6. Sign in with two different customer accounts; verify profile and order isolation.
7. Place a low-value test order with an in-stock product; verify transaction, transaction_items, storefront_order_details, pending payment, and stock deduction.
8. Confirm the transaction and order details can be reviewed in Admin Sales / Orders.
9. Cancel the test order from the staff workflow and confirm stock is restored exactly once.
10. Test inactive products, invalid product IDs, insufficient stock, two concurrent checkouts, and repeated submissions.

## Not production-ready yet

- No online payment provider or verified webhook is configured.
- Current order submission records payment as pending; method is marked `To be confirmed`.
- The current database function does not yet include a durable idempotency key or automatic expiry/release of stale pending orders. Prevent duplicate submissions in the UI, and add server-side idempotency before production.
- Wishlist is not persisted.
- Delivery, cancellation, return, refund, and privacy policies need owner approval.
