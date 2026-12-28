# Atelier — 3D Car Configurator & Interactive Automotive Showroom

An interactive fullstack 3D automotive showroom built with **Next.js (App Router)**, **React Three Fiber / Three.js**, **GSAP**, **Zustand**, **Zod**, and **Supabase** (PostgreSQL, Auth, Row Level Security, and Storage).

**Live Demo:** https://atelier-3d-showroom.vercel.app  
**Repository:** https://github.com/Aajruntzxx/atelier-3d-showroom

> Designed with a subtle **Klaten, Central Java** heritage aesthetic (*Andesit, Bayat & Umbul*) — featuring adaptive dark/light studio UI themes, clean monochrome controls, and Indonesian Rupiah (`IDR`) pricing.

---

## Preview & Media

> _Tip for showcasing on GitHub & CV: capture clean screenshots from the live Vercel site (without browser dev overlays) and save them inside `docs/`:_
> - `docs/preview-desktop.png` — Full desktop showroom view
> - `docs/preview-mobile.png` — Mobile split-screen live 3D preview
> - `docs/demo.gif` — Short 15–30s walkthrough (orbit, paint change, lights, camera preset, exhaust rev)
>
> Once uploaded, uncomment the tags below:
> <!--
> ![Desktop Showroom](docs/preview-desktop.png)
> ![Mobile Split-Screen](docs/preview-mobile.png)
> ![Demo Walkthrough](docs/demo.gif)
> -->

---

## Key Features

- **Real-Time 3D Showroom Viewer**
  - Draco-compressed `.glb` models loaded dynamically from **Supabase Storage** with automatic cache disposal (`useGLTF.clear`) when switching vehicles.
  - Procedural 3D fallback (`ProceduralCar`) implementing the same material hooks if a `.glb` URL is unavailable.
  - Studio lighting presets (**Malam Andesit**, **Pagi Umbul**, **Senja Plaosan**) with adaptive dark/light UI theming.
  - Default launch style: dark studio (`Malam Andesit`), **Putih Kapur** body paint, and **Gloss Black** rims.
- **Deep Customization Controls**
  - Exterior paint swatches + custom color picker, finish presets (`Solid`, `Metallic`, `Matte`, `Pearl`), and two-tone black roof.
  - Wheels, tire textures (`Street`, `Semi-Slick`, `Tire Shine`), brake calipers, ride height/stance, Chrome Delete, and window tint.
  - Body kit & aero (front lip, side skirts, rear diffuser, ducktail/GT wing) and factory exhaust layouts (`Single`, `Dual`, `Quad`).
  - Symmetrical headlights, fog lights, DRL colors, smoked lenses, and smooth `lerp` transitions inside `useFrame` (without React `setState`).
  - Interior seats, materials, dashboard trims (procedural carbon, brushed aluminum, wood veneer textures), ambient LED strips, steering accent, and seatbelts.
- **Cinematics, Audio & Hotspots**
  - Smooth GSAP camera presets (`Hero`, `3/4`, `Velg`, `Belakang`, `Interior`) with automatic `OrbitControls` locking during transitions.
  - Inside-cabin 360° look-around view with dedicated dashboard/seat/panorama sub-views.
  - Hold-to-rev inline-6 **Web Audio API** exhaust synthesizer (`Gas` button or hold `Space`) with live RPM gauge.
  - Optional interactive 3D spec hotspots (`Hotspot`).
  - High-resolution PNG snapshot capture & build summary sheet.
- **Mobile-First Split-Screen Experience**
  - Non-blocking split-screen live preview (`56dvh` interactive 3D car above, `44dvh` bottom configurator sheet below) with swipe-down/up gestures (`Luas` / `Ringkas`), tap-outside-to-close (preserving 3D drag/orbit), and keyboard shortcuts (`Esc`, `P`, `L`, `R`, `H`, `1–5`).
- **Fullstack Garage, Auth & Comparison**
  - **Supabase Single Source of Truth:** live catalog (`vehicles`, `options`), **Error / Retry** state without mock fallback data.
  - **1-Click Google OAuth** (PKCE callback at `/auth/callback`) alongside optional Email/Password auth (Custom SMTP ready).
  - **Cloud Garage:** save, reload, edit, update, duplicate, and delete named builds (including custom modifications JSONB & optional PNG thumbnails uploaded to Supabase Storage).
  - **Side-by-Side Comparison (`/compare`):** compare vehicle models or saved configurations with spec differences and price deltas.

---

## Architecture

```mermaid
flowchart LR
    U["Browser (Desktop / Mobile)"] --> N["Next.js 15 App Router (Vercel)"]
    N --> R3F["Three.js / R3F 3D Canvas"]
    N --> API["Route Handlers + Zod"]
    R3F -->|"Draco .glb (public URL)"| ST["Supabase Storage (models / thumbnails)"]
    API -->|"Server-side price recalc + RLS"| DB["Supabase PostgreSQL"]
    U <-->|"PKCE OAuth / Email Auth"| AU["Supabase Auth (Google + SMTP)"]
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js `^15.3.0` (App Router), React `^19.1.0`, TypeScript `^5.8.2` (strict) |
| **Styling** | Tailwind CSS `^3.4.17` |
| **3D Graphics** | Three.js `^0.175.0`, `@react-three/fiber` `^9.1.2`, `@react-three/drei` `^10.0.6`, `@react-three/postprocessing` `^3.2.2`, `postprocessing` `^6.39.6` |
| **State & Animation** | Zustand `^5.0.3`, GSAP `^3.12.7` |
| **Backend & Validation** | Next.js Route Handlers (Node.js runtime), Zod `^3.24.2` |
| **Database, Auth & Storage** | Supabase (`@supabase/supabase-js` `^2.49.4`, `@supabase/ssr` `^0.6.1`) |
| **Deployment** | Vercel |

---

## Security & Performance Highlights

- **Server-Side Price Recalculation:** `POST /api/configurations` and `PATCH /api/configurations/[id]` never trust a client-supplied total price; totals are recalculated strictly from PostgreSQL `vehicles.base_price` and `options.price`.
- **Row Level Security (RLS):** `vehicles` and `options` are public read-only; `saved_configurations` and `thumbnails` uploads are scoped to `auth.uid()`.
- **Strict Input & URL Validation:** Zod validates all payloads, UUIDs, hex codes, and enforces `https://` URLs (blocking `javascript:` / `data:` injection). Thumbnail uploads enforce `image/png` and a **5 MB** limit.
- **HTTP Security Headers & Open-Redirect Guard:** `next.config.ts` disables `X-Powered-By` and configures `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, and `HSTS`; `/auth/callback` validates redirect paths and `x-forwarded-host`.
- **GPU Optimization:** Graphics quality presets (`Performa`, `Seimbang`, `Tinggi`) dynamically scale `dpr`, `antialias`, shadow map sizes, and conditionally skip `<EffectComposer>` on `Performa` mode. Non-structural meshes (glass, lenses, interior) skip shadow casting, and `useFrame` uses threshold early-exits with zero React `setState`.

---

## Local Setup

### 1. Clone & Install

```bash
git clone https://github.com/Aajruntzxx/atelier-3d-showroom.git
cd atelier-3d-showroom
npm install
```

### 2. Configure Environment Variables

Copy [.env.local.example](.env.local.example) to `.env.local` and fill in your Supabase project credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

### 3. Set Up Supabase Database & Storage

1. Open **Supabase Dashboard → SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql) (creates `vehicles`, `options`, `saved_configurations`, RLS policies, `updated_at` trigger, and public `models` & `thumbnails` buckets).
2. Upload your Draco-compressed `.glb` model to **Storage → `models`** (e.g., `bmw-f31.glb`). See [`BLENDER_EXPORT_GUIDE.md`](BLENDER_EXPORT_GUIDE.md) for mesh naming conventions.
3. Update `model_url` in [`supabase/seed.sql`](supabase/seed.sql) with your project reference, then run it in **SQL Editor**.
4. *(Optional)* Configure **Google OAuth** under **Authentication → Sign In / Providers → Google**, and add `http://localhost:3000/auth/callback` (and your production URL) under **URL Configuration → Redirect URLs**.

### 4. Run Development Server

```bash
npm run dev
```

Open http://localhost:3000.

### Useful Scripts

```bash
npm run typecheck   # TypeScript type check (tsc --noEmit)
npm test            # Unit tests (Node.js native test runner)
npm run lint        # ESLint
npm run build       # Production build
```

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── vehicles/route.ts               # Public catalog endpoint
│   │   └── configurations/                 # Authenticated CRUD + server-side pricing
│   ├── auth/callback/route.ts              # Supabase OAuth PKCE callback
│   ├── compare/page.tsx                    # Side-by-side comparison page
│   ├── layout.tsx                          # Fonts & root metadata
│   └── page.tsx                            # Showroom entry (Server Component)
├── components/
│   ├── showroom/                           # 3D Scene, CarModel, CarAddons, CameraRig, Environment
│   └── ui/                                 # TopBar, ControlPanel, CameraBar, Auth/Garage/Summary modals
├── lib/                                    # Supabase clients, storage helper, pricing, validators, audio
├── store/useConfiguratorStore.ts           # Zustand configurator state
└── types/configurator.ts                   # Strict shared TypeScript types
supabase/
├── schema.sql                              # Idempotent schema, RLS & storage policies
└── seed.sql                                # Sample vehicle & Klaten heritage options (IDR)
```

---

## 3D Model Attribution & Disclaimer

- **3D Vehicle Model (`BMW 3 Series Touring F31`):** Used strictly for **non-commercial educational and portfolio demonstration purposes**. All trademarks and vehicle designs belong to their respective owners.
  - *Model Source / Creator:* `_[Replace with original creator name & link, e.g. Sketchfab / CGTrader attribution]_`
  - *License:* `_[Replace with exact license, e.g. CC-BY-4.0 / Personal Non-Commercial]_`
- **Pricing Disclaimer:** All Indonesian Rupiah (`IDR`) base prices and option deltas in this application are **simulated demonstration values** and do not reflect official dealership pricing.

---

## License

Application source code is shared for portfolio showcase purposes. Feel free to inspect the architecture; please respect the separate license of any third-party 3D assets.
