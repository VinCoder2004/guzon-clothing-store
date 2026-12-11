# Category Links Fix — Quick Instructions

The homepage collection buttons previously searched for `Tops`, `Bottoms`, and `Outerwear` as exact product categories, but the database catalog stores `T-Shirts`, `Polo Shirts`, `Jeans`, `Shorts`, `Hoodies`, and `Jackets`.

The updated `src/App.jsx` groups those category names correctly:
- Tops = T-Shirts + Polo Shirts
- Bottoms = Jeans + Shorts
- Outerwear = Hoodies + Jackets

## Apply to your existing customer storefront
1. Back up the existing customer storefront folder.
2. Extract this patch ZIP.
3. Copy `src/App.jsx` into your existing project's `src` folder and replace the old file.
4. Keep your current `.env` file. Do not replace it.
5. Run `npm run dev`.

No SQL or database changes are needed. Do not rerun the seed SQL or customer integration migration.
