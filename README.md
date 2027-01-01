# Brew — Cafe & Restaurant App (Next.js + TS + RTK Query + Supabase)

## What's included (working, wired to real Supabase data)
- Next.js App Router, TypeScript, Tailwind v4, dark/light theme (next-themes + CSS vars)
- RTK Query as the data layer, via a custom baseQuery that talks to Supabase JS (`src/store/baseQuery.ts`) — every endpoint still goes through PostgREST + RLS
- Full Supabase schema + RLS policies + seed: `supabase/schema.sql`
- Mobile + OTP auth (Supabase phone auth) — `src/lib/auth.tsx`, `/login`
- Hardcoded single owner/admin account (`OWNER_EMAIL`/`OWNER_PASSWORD` env vars), signed cookie, `middleware.ts` gates `/owner/**`
- Owner panel at `/owner`: dashboard stats, products/categories/offers/discount-codes CRUD, order status management, review moderation, broadcast notifications
- Basket, checkout with discount codes, order history
- Hero banner, categories, product grid, product detail (shared-element morph transition), reviews
- Address book with Leaflet map pin picker (`MapPreview` / `LeafletMap`)
- PWA: manifest, service worker (`public/sw.js`), install prompt, push subscribe/notify API routes
- SEO: metadata, `robots.ts`, `sitemap.ts`
- Reused/upgraded animation patterns from your Volleyball Crew project: `Shell`, `BottomNav` (animated pill), `NavProgress`, `ThemeColorSync`, `Skeletons`, `Pwa`, `Intro` (morph splash), plus new `Tilt` (3D perspective) and morph transitions throughout

## Setup
1. `cp .env.example .env.local` and fill in Supabase URL/anon key, VAPID keys, and `OWNER_EMAIL`/`OWNER_PASSWORD`.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. In `profiles`, after your first OTP sign-in, you can manually set `is_admin = true` on a row if you also want a Supabase-auth-based admin — the owner panel itself works independently via the hardcoded login.
4. `npm install && npm run dev`

## Changelog — latest pass

- **Iranian phone sign-in**: Supabase's phone-OTP SMS providers don't cover Iran, so `/api/auth/otp` issues a static code (`OTP_STATIC_CODE`, default `12345`) but still mints a *real* Supabase session via the service role (find-or-create user → one-time password → `signInWithPassword` → tokens handed to the browser's `supabase.auth.setSession`). Swap the "send" branch for a real SMS provider later; everything downstream (RLS, sessions) already works for real.
- **Fixed: product detail page returning empty.** Links were inconsistently passing a product's `id` in some places and `slug` in others while the query only matched `slug`. `getProduct` now matches id-or-slug, and every internal link resolves to the product's `slug`.
- **Fixed: basket not working at all.** Two real bugs: (1) `cart_items`' uniqueness was declared directly on a `jsonb` column, which Postgres can't use in a `UNIQUE`/`ON CONFLICT` clause — every upsert was silently failing. Fixed with a generated text column (+ a migration block in `schema.sql` for databases that already ran the old version). (2) `getCart` never joined `products`, so item names/images were always blank even when rows existed.
- **Fixed: owner panel was fighting its own RLS.** The owner login is a static cookie, not a Supabase auth session — so `is_admin()` (which checks `auth.uid()`) could never pass, meaning most admin reads/writes were silently blocked. All admin-only operations (full order list + status updates, catalog CRUD, discount codes, review moderation, broadcasts, full product/category/offer lists including inactive rows) now go through a new service-role proxy: `/api/admin/db`, gated by the same signed owner cookie as everything else under `/owner`.
- **Likes**: new `liked_products` table + RLS, `likesApi`, a heart `LikeButton` on product cards, and a `/likes` page. Bottom nav now shows Likes instead of Notifications.
- **Notifications moved into the header only**: a portal-based dropdown (`NotificationPanel.tsx`) ported from your Haikyuu reference's `notification-list.tsx` — card-stack reveal, bell-shake, mark-as-read. In the owner panel it additionally shows pending orders.
- **Visuals ported from the Haikyuu reference**: `NavProgress` (click-triggered borealis bar), shimmer skeleton (`.skeleton-shimmer`), and a `Media` wrapper (skeleton until the image actually finishes loading) are now used everywhere instead of bare `next/image`.
- **Unified card look**: `.card` / `.card-flat` / `.nav-shell` all use the exact box-shadow spec you provided, light and dark.
- **S3 uploads**: `/api/admin/upload` + `ImageUploader` component, wired into the product and offer/hero-banner forms — owner can now upload real files instead of pasting URLs (S3-compatible; Supabase Storage's S3 connection works too).
- **Owner panel mobile shell**: its own animated bottom nav (same pill pattern as the customer app) + a "more" bottom sheet for the rest of the sections, plus a mobile header with its own theme toggle and the richer notification panel.
- **Pagination** added to the owner Products, Orders, and Reviews lists.
- **Intro & page-entrance animation** rebuilt: staggered letter reveal + ambient gradient glow + progress sweep on first load; Home and Categories now use a shared `Reveal` stagger wrapper for their sections.
- A root `template.tsx` was added so every route gets a clean fade/slide-in on navigation.

### Honest caveat on the card→detail shared transition
The glitch you saw was mostly the id/slug mismatch above — fixed, since the shared `layoutId` on the product image now actually matches between the grid card and the detail page. That said, Next.js's App Router fully unmounts a page before mounting the next one, so a textbook FLIP shared-element transition across routes (the old page still half-visible while the new one animates in) isn't something `template.tsx` can give you by itself — what you'll see now is correct, consistent, but not a true cross-page morph. Getting that fully glitch-free would mean adopting Next's experimental View Transitions support or restructuring navigation to keep both pages mounted during the transition — say the word if you want that pursued.

## Changelog — latest pass (2)

- **`npm install` without `--force`**: the conflict was `react-leaflet@4` (peer: React 18) against React 19. It was unused (the map uses plain `leaflet`), so it and a few other unused deps were removed.
- **"Phone logins are disabled"**: sign-in no longer touches Supabase's Phone provider at all. Each phone number maps to a synthetic email on the always-enabled email provider (`98912…@phone.brew.local`); the real number is stored in user metadata and copied to `profiles.phone` by the DB trigger (re-run the trigger part of `supabase/schema.sql`). OTP is now one box per digit (auto-advance, paste, Persian digits, auto-submit).
- **Product detail**: proper skeleton while loading, a real "not found" state, and the theme-icon hydration mismatch (header + owner shell) is fixed.
- **Header user menu** now anchors to the right edge and can't leave the viewport.
- **Product card**: add button no longer sits on the price; it straddles the image edge, springs/spins on hover and tap, and morphs into a check mark after adding.
- **Bottom nav**: new "socket dock" — the active tab carves a round hole in the bar and a glossy 3D sphere pops out of it; both slide between tabs with an overshooting spring.
- **Card → detail transition**: replaced the old layoutId approach with a persistent overlay that starts on the tapped image, grows and spins into the exact rect of the detail image, then hands over to the real element (no jump). Direct visits / reloads simply skip it.
- **Search + AI mode** above the hero banner (as in the reference). Normal mode filters the menu instantly; the in-field "حالت هوشمند" pill sends the request to `/api/ai/search`, which asks OpenRouter (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`) to choose from your real active products only.
- **Hero banner**: the slider already reads active rows from `offers`; the owner panel page `بنر اصلی و پیشنهادها` now supports create, edit, activate/deactivate, ordering, image upload.

## Changelog — latest pass (3)

- **schema.sql is now re-runnable**: every policy is `drop policy if exists … ; create policy …`, so the "policy already exists" error is gone. Note the old script aborted at that error, which is also why the later cart migration never ran ("column selected_options_key does not exist").
- **Basket add**: the code no longer depends on any special column or `ON CONFLICT`. It looks for the same product+options line, then increments or inserts. The profile row is also guaranteed at login. (My earlier claim that Postgres can't put `jsonb` in a UNIQUE constraint was wrong — it can — so the generated column and its migration were removed. If you already added it, it's harmless.) The cart updates optimistically: the nav badge pops and the basket icon hops instantly, then the server confirms.
- **Intro**: brand name reveals letter by letter, the tagline word by word, then boxes (banner, pills, cards) spring in; after the splash lifts, the real page boxes reveal with the same stagger.
- **Card → detail morph**: box and spin now share one duration/ease, so the single 360° turn decelerates and ends exactly as the image lands; the overlay hands over to the real image with a short cross-fade.
- **Profile, map, basket** redesigned (hero card with stats, address cards with default/delete, expandable orders; address bottom-sheet with place search, "my location", tap/drag pin, auto-filled address, dark-mode tiles; basket with steppers, address, discount states, summary and a sticky checkout bar).
- **AI mode voice input** (mic button appears in AI mode): `react-speech-recognition` (Web Speech API, `fa-IR`) turns speech into text and sends it to the AI. A full-screen blurred overlay shows candle bars driven by the real microphone level. Works in Chrome/Edge/Safari; not in Firefox. Needs HTTPS (localhost is fine).

## Known simplifications / next steps
- `/owner/login` currently renders inside the owner sidebar shell (cosmetic only) — move it into a route group (`(owner-auth)`) to drop the sidebar there.
- Image URLs are placeholders — swap in your own asset URLs via the owner Products/Offers/Categories forms.
- `/api/push/notify` should be called server-side only in production (it's a trusted server route gated by `PUSH_SECRET`, but the owner notifications page currently calls it from the browser for simplicity — move that call into a server action before shipping).
- No automated tests included yet.
- This is a strong, functional first pass of a very large spec — treat it as the real foundation to iterate on (styling polish, more admin reports, loyalty points, real-time order tracking, etc.) rather than a finished, audited production app.
