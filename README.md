# Ivory · Handmade with love

E-commerce website for **Ivory**, a handmade gifting studio in Kerala: custom photo frames, personalised gift boxes, hampers, bouquets and crafts.

- **Build Your Own Gift** (`/build-a-gift`): 2D interactive gift builder. Choose a box (Small / Medium / Large), add items with live capacity slots, customise ribbon colour, tissue filler and a handwritten script note card. An offscreen 2D canvas generates a lightweight preview image saved with your order.
- **Custom Photo Frame** (`/custom-frame`): upload a photo (JPG/PNG/HEIC up to 20 MB), choose a size from 2×2 to A2, crop with true aspect ratios and orientation toggle (Portrait / Landscape), and select handcrafted mouldings (Natural wood, Walnut, White, Black, Gold). Visualise your frame on a true-to-scale wall with customisable wall colours (Cream, White, Sage, Dark) above a 48″ sideboard, on a tabletop display easel with interactive 3D tilt, or in a side-by-side scale comparison.
- **Design Ideas & References** (`/references`, `/references/[slug]`): curated design catalogue showcasing bespoke customer orders and gifting ideas with filterable categories, occasion tags, dynamic customisation fields, lead times and pre-filled WhatsApp enquiry links.
- **Local Admin Dashboard** (`/admin`): 100% database-free, browser-based local management with PIN protection (`1234`). Full order tracking, manual order creation, expense tracking with receipt upload, profit & margin KPIs, interactive bar charts, CSV export, and Design References CRUD with zero-dependency ZIP export.

**Stack:** Next.js 14 (App Router, TypeScript) · Tailwind CSS + shadcn/ui tokens · Framer Motion · Zustand (with local persistence) · react-easy-crop · Sharp (responsive WebP generator) · Cloudflare Workers / OpenNext ready.

---

## Quick Start (Zero Database / Local Preview)

No accounts or external databases required. The site runs out of the box with bundled sample data and browser `localStorage`.

```bash
npm install
npm run dev     # http://localhost:3000
```

1. **Browsing, Gift Builder & Frame Builder:** fully interactive with live previews.
2. **Checkout:** WhatsApp checkout and local order saving work immediately without Supabase.
3. **Local Admin:** visit `/admin` and enter PIN `1234` (configurable via `NEXT_PUBLIC_ADMIN_PIN`).

---

## Local Admin Mode & Data Layer

Ivory operates on an offline-first, database-free architecture powered by `lib/local-db.ts`:

- **PIN Security:** protected by a lock screen (`NEXT_PUBLIC_ADMIN_PIN`, default `1234`). Successful login is preserved per browser session in `sessionStorage`.
- **Local Storage Architecture:** orders, expenses, profit calculations, reference overrides, and custom expense categories persist in browser `localStorage` under `ivory_local_db_v2` with built-in versioning and schema migrations.
- **Quota Error Handling:** catches storage limit warnings gracefully with prompt notices ("Storage full: export a backup and remove old receipt photos").
- **Settings & Backup:**
  - **Export JSON:** one-click full backup of orders, expenses, categories and references.
  - **Import JSON:** restore data from a previous backup.
  - **Reset to Sample Data:** resets the store to 9 realistic sample orders, expenses and categories.
  - **Clear All Data:** safely purge local storage with explicit confirmation.

### Managing & Publishing Design References

1. Go to `/admin` → **References** tab.
2. Create, edit or bulk-import references from photo uploads or completed customer orders.
3. Click **"Export references for website"**: downloads a self-contained ZIP file containing:
   - `references.json` with all reference metadata.
   - All uploaded reference images.
4. Extract `references.json` to `public/data/references.json` and images to `public/images/references/` to commit and publish them to all website visitors statically!

---

## Responsive WebP Image Pipeline

All imagery across the website is converted and served as highly optimised WebP variants:

- **Optimization Script:** `scripts/optimize-images.mjs` uses `sharp` to process all JPG/PNG files in `public/images/**`:
  - 3 responsive widths: **640 px**, **1080 px**, and **1600 px** (preserving aspect ratio without upscaling).
  - WebP quality **82** for lifestyle and product photos; **near-lossless WebP (quality 90)** for transparent cutouts and logos.
  - Generates variants alongside originals (e.g., `image-640.webp`, `image-1080.webp`, `image-1600.webp`).
  - Achieves **~89.3% bandwidth savings** (115 MB → 12.2 MB).
- **Automated Workflow:**
  ```bash
  npm run images    # runs scripts/optimize-images.mjs
  npm run build     # runs prebuild hook to ensure all images are up-to-date
  ```
- **Cloudflare Free Plan Compatibility:**
  `next.config.mjs` sets `images: { unoptimized: true }`, ensuring Cloudflare Workers on the free tier serve pages quickly without hitting edge image transformation limits.
- **`<SmartImage />` Component (`components/ui/smart-image.tsx`):**
  Renders responsive `<picture>` elements with `srcset`, lazy loading, async decoding, layout-shift reservation (`aspect-ratio`), and soft placeholder backgrounds.
- **Client-Side Uploads:**
  Customer photos in frame and reference builders keep the full-resolution file for print production while converting on-screen previews to WebP in the browser (max 1600 px, quality 0.85). Full HEIC/HEIF support is included via `heic2any`.

---

## Builders Architecture (No 3D / Lightweight)

### 1. Build Your Own Gift (`/build-a-gift`)

Rebuilt completely without Three.js or WebGL:
- **Top-View Box Preview:** high-resolution open box background.
- **Item Cutouts:** transparent item images laid out in an animated CSS grid.
- **Capacity Management:** live visual progress bar showing slots used vs box capacity.
- **Personalisation:** live ribbon tinting, filler colours, and real-time script typography rendered on a vintage note card.
- **Preview Capture:** lightweight 2D `<canvas>` export (<150 KB WebP) attached to the cart item for display across the cart, checkout, and admin dashboard.

**Photo Specifications for Custom Box/Items:**
- Box top-view background: **1600 × 1600 px**
- Item transparent cutouts: **800 × 800 px** PNG or lossless WebP

### 2. Custom Photo Frame Builder (`/custom-frame`)

Built entirely with realistic HTML/CSS moulding:
- **Real Aspect Ratios:** supports Square (2×2, 3×3, 4×4, 5×5) and Rectangles (4×6, 5×7, 10×8, A5, A4, A3, A2) with orientation toggle (Portrait / Landscape).
- **Realistic Moulding:** multi-layer bevelled edges, wood-grain linear gradients for Natural wood and Walnut, satin finishes for Black and White, and brushed metallic reflections for Gold. Moulding thickness scales proportionally to the physical frame dimensions.
- **Museum Mat & Glass:** bevel-cut inner mount with realistic drop shadow and diagonal glass sheen reflection.
- **Visualisation Modes:**
  - **Frame Stage:** isolated framed artwork at true proportions.
  - **See on Wall:** room preview drawn to scale above a 48″ sideboard, with customisable wall colours (**Cream linen, Gallery white, Botanical sage, Midnight studio**).
  - **View on Table:** standing table display with wooden tabletop, standing easel strut shadow, and interactive CSS 3D tilt on hover.
  - **Compare Sizes:** all 11 sizes displayed to relative scale with desk and wall art references.

---

## Switching to Supabase Later (Optional)

The application remains fully decoupled from external databases, but the Supabase integration code is preserved for when you want multi-user cloud persistence:

1. Create a project at [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Configure `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ADMIN_EMAILS=owner@ivoryhandmade.in
   ```
4. Run `npm run seed` to populate Supabase tables with initial catalogue data.

---

## Deployment (Cloudflare Workers via OpenNext)

Because Three.js and heavy dependencies have been completely removed and images use static WebP variants:
- **Server Bundle Size:** dramatically reduced, well within the Cloudflare Workers free plan limit (under 1 MB compressed worker script).
- **Client JavaScript:** First Load JS shared by all pages is **~87.7 kB**.
- **Build & Validate:**
  ```bash
  npm run typecheck    # 0 errors
  npm run lint         # 0 warnings
  npm run build        # production build with static pre-rendering
  ```

---

## Brand Aesthetics & Guidelines

- **Colours:** Ivory (`#FFFDF9`), Cream (`#FBF8F3`), Beige (`#F3ECE1`), Brand Sage (`#6E7F52`), Sage Dark (`#5A6943`), Ink (`#4A2A17`), Brown (`#6B3A1E`).
- **Typography:**
  - Headings: *Cormorant Garamond* (editorial, serif)
  - Labels & Navigation: *Jost* (geometric, clean)
  - Script Accents: *Alex Brush* (warm handwritten feel)
- **Currency:** formatted with Indian Rupee symbol `₹` via `toLocaleString('en-IN')`.
