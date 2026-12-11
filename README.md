# P/RETAIL Editorial Storefront Redesign

This package refreshes the P Retail Clothing customer storefront with an editorial streetwear direction inspired by the visual reference: off-white canvas, black typography, acid-lime accents, asymmetric campaign collage, cleaner navigation, and more consistent shopping surfaces.

## What changed

- Replaced the conventional full-width hero with an editorial campaign collage.
- Added a moving lime campaign strip and redesigned service-promise row.
- Updated the header, wordmark, navigation, product discovery controls, and product cards.
- Restyled the account panel, product details modal, saved items, cart drawer, order history, and checkout steps.
- Reworked the brand-story and category sections plus campaign panel and footer.
- Improved responsive layouts for tablet and mobile, including the mobile menu icon state.

## What was intentionally preserved

- Vite + React + Tailwind CSS project structure.
- Existing Supabase client, environment variable names, and connection pattern.
- Existing catalog RPC and category grouping behavior.
- Existing customer authentication, customer profile, order history, and checkout RPC logic.
- Existing product grouping, selected-variant identifiers, and idempotency-key behavior.
- Existing dependencies; no new npm package is required for this redesign.

## Apply the source patch to an existing project

1. Make a backup of your current customer storefront folder.
2. Stop the running Vite server.
3. Extract the source patch ZIP.
4. Copy the included files into the matching locations in your existing project, preserving the `src` folder structure.
5. Keep your existing `.env` file. Do not replace it with `.env.example`.
6. Start the project with `npm run dev`.
7. Run `npm run build` to verify a production build on your machine.

The patch contains:
- `src/App.jsx`
- `src/main.jsx`
- `src/redesign.css` (new visual layer)
- `index.html`

## Database

No SQL migration or database update is required for this visual redesign.
