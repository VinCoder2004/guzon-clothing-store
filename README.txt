P Retail Clothing – current-source variant grouping patch

This patch is based on the App.jsx you uploaded and the catalog.js source you pasted.

Files included:
- src/App.jsx: updated to use the selected size's real product UUID for checkout, disable unavailable sizes, and send the required idempotency UUID to storefront_create_order.
- src/catalog.js: groups SKU rows into one product card per product name/category/color and keeps size-specific variant IDs and stock flags.

Install:
1. Back up your current customer storefront src/App.jsx and src/catalog.js.
2. Extract this ZIP.
3. Copy both files from p-retail-customer-storefront/src/ into your customer storefront src/ folder, replacing those two files.
4. Keep supabase.js, ProductCard, AccountPanel, CSS, .env, and all other files unchanged.
5. Run npm run dev and test one product with at least two size variants.

Do not put these files in the Admin System.
