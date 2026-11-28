<p align="center">
  <img src="docs/images/render-golden-hour.png" alt="The AUREL tower at golden hour on the Marina bay, rendered in the browser" width="100%">
</p>

<h1 align="center">AUREL — Residences Beyond Ordinary</h1>

<p align="center">
  An immersive 3D architectural showroom and property sales website, built with Next.js, React Three Fiber and Three.js.<br>
  Orbit the tower, open any floor, walk through a residence, and book a viewing — all in the browser.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-c4a47c"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-101110">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-101110">
  <img alt="Three.js r187" src="https://img.shields.io/badge/Three.js-r187-101110">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-101110">
</p>

<p align="center">
  <a href="docs/video/aurel-showroom-tour.mp4"><b>▶ Showroom tour (2:49)</b></a> &nbsp;·&nbsp;
  <a href="docs/video/aurel-architecture-story.mp4"><b>▶ Architecture story (0:41)</b></a> &nbsp;·&nbsp;
  <a href="docs/README.md"><b>Full gallery</b></a>
</p>

---

AUREL is a fictional 20-level residential tower on the Marina bay of the fictional city of Port Calder. The website treats it like an interactive digital twin. You can hover any level to see live availability, fly into a furnished cutaway floor plan, focus a residence, and then walk through it at eye level. The sales side is fully working: search and filters synchronised with the 3D model, comparison, saved homes, a mortgage calculator, validated viewing, inquiry and reservation forms, SVG floor-plan downloads and generated PDF brochures.

Everything you see — the tower, 67 furnished residences, the podium, gardens, city and bay — is generated procedurally at runtime. There are no third-party 3D models, photos or HDRIs, and a real GLB model can replace the procedural tower without changing the rest of the app.

> **Sample data.** AUREL, Port Calder, the Marina District, and all prices, availability, areas and points of interest are fictional demonstration data. Nothing here is an offer, and any resemblance to a real development is coincidental.

## Contents

- [Showcase](#showcase)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Routes and deep links](#routes-and-deep-links)
- [Controls](#controls)
- [How it works](#how-it-works)
- [Customising](#customising)
- [Accessibility](#accessibility)
- [Testing and browser support](#testing-and-browser-support)
- [License and credits](#license-and-credits)

## Showcase

### Cinematic arrival

A loading screen tracks real asset progress, then the camera sweeps in from the bay to the tower. The hero view rotates slowly until you take control.

![Intro: the camera flies in from the bay to the tower](docs/gifs/01-intro-reveal.gif)

### Choose a floor

Hover any level to highlight it in gold and dim the rest. A tooltip shows its residences, availability, starting price, elevation and view. Click the level, and the floors above lift away, the façade is cut back along a gold section line, and the camera tilts into a furnished isometric plan. The elevator panel on the right lists every level with per-residence availability and stays in sync with the 3D hover.

![Hovering a level and opening its cutaway floor plan](docs/gifs/02-floor-selection-cutaway.gif)

### Furnished floor plans

Every level opens as a dollhouse with walls, doors, glazing, balconies and furniture. Switch between isometric and top-down views, toggle architectural dimensions, and pick a residence from the plan or the panel.

![Top-down floor plan with architectural dimensions](docs/gifs/03-top-down-plan-dimensions.gif)

### Residence details and sales actions

Focusing a residence frames it in the building and opens its details: price, monthly estimate, bedrooms, bathrooms, areas and view. From the same panel you can:

- explore the interior or start a guided virtual tour;
- schedule a viewing, or request a reservation (or join the waiting list for sold homes);
- save the home or add it to a comparison;
- contact sales;
- download the floor plan as SVG, or a generated PDF brochure.

<p align="center"><img src="docs/images/08-residence-details-9B.png" alt="Residence 9B focused in the cutaway with its details panel" width="100%"></p>

### Walk through the residence

Step inside at eye level. You can:

- walk with WASD or the arrow keys on desktop, or a joystick on touch screens;
- look around by dragging, or with optional pointer lock;
- glide between rooms with hotspots or the mini-map;
- open doors, switch room lights and draw the curtains.

Walls, closed doors and furniture block movement. A guided tour glides through each room in turn.

![From the residence into the interior walkthrough](docs/gifs/04-residence-to-interior.gif)

### Interior themes and materials

Switch between three interior schemes: **Modern Luxury**, **Japandi Minimalism** and **Contemporary Classic**. Each swaps real materials and furniture geometry, not just colours. You can also change the upholstery, wood and stone on their own, by clicking the furniture or using the panel.

![Switching interior themes and materials](docs/gifs/05-interior-themes-materials.gif)

| Modern Luxury | Japandi Minimalism | Contemporary Classic | Night |
| --- | --- | --- | --- |
| ![Modern Luxury interior](docs/images/09-interior-modern-luxury.png) | ![Japandi Minimalism interior](docs/images/10-interior-japandi.png) | ![Contemporary Classic interior](docs/images/11-interior-contemporary-classic.png) | ![Interior at night](docs/images/12-interior-night.png) |

### Exploded structure

Pull the building apart level by level to show how it is made. Toggle the façade, structure, floor layouts and landscape, and control how far the levels separate.

![Exploded view of the tower's structure](docs/gifs/06-exploded-structure.gif)

### Light and time of day

A physically based sky drives the sun, moon, reflections and shadows. Use the slider, six presets (sunrise, morning, afternoon, golden hour, sunset, night) or the automatic day-to-night cycle. At night the windows glow and interiors light up progressively. Seven camera presets frame the tower: bay front, east, west, north, aerial, street and top.

![Day-to-night cycle](docs/gifs/07-day-to-night.gif)

| Golden hour | Sunset | Night |
| --- | --- | --- |
| ![Golden hour render](docs/images/render-golden-hour.png) | ![Sunset render](docs/images/render-sunset.png) | ![Night render](docs/images/render-night.png) |
| **Aerial** | **Street level** | **Bay front, morning** |
| ![Aerial render](docs/images/render-aerial.png) | ![Street-level render](docs/images/render-street-level.png) | ![Bay-front render](docs/images/render-bay-front.png) |

### Amenities

Fly to each of the nine amenities, from the rooftop infinity pool to the private parking, each with its own description, level and opening hours:

- Rooftop Infinity Pool
- Garden Lobby
- Private Lounge
- Co-working Studio
- Fitness Centre
- Wellness & Spa
- Landscaped Gardens
- Children's Playground
- Private Parking

![Amenities fly-through](docs/gifs/08-amenities-flythrough.gif)

### Search, compare and save

You can filter by any combination of:
- bedrooms;
- residence type;
- price, area and level ranges;
- view direction;
- availability.

Matching residences light up in the 3D tower as you filter. Results can be sorted by level, price or area. Compare up to three homes side by side, and keep a saved list that persists between visits.

![Filtering residences and opening a result](docs/gifs/09-search-to-residence.gif)

| Search with 3D highlighting | Comparison |
| --- | --- |
| ![Search panel with matching residences highlighted in 3D](docs/images/18-search-filters-3d-highlight.png) | ![Three residences compared side by side](docs/images/19-compare-residences.png) |

### Sales tools

- **Forms:** viewing requests, sales inquiries and reservation requests. They validate inline, with accessible error messages, on the client and again on the server.
- **Mortgage calculator:** adjusts price, down payment, interest rate and term.
- **Brochures:** a PDF brochure is generated for every residence, with a cover, specification table, vector floor plan and mortgage estimate.
- **Contact buttons:** email, phone and WhatsApp buttons appear only when you configure them.

| Viewing request | Mortgage calculator |
| --- | --- |
| ![Viewing request form](docs/images/20-viewing-request-form.png) | ![Mortgage calculator](docs/images/21-mortgage-calculator.png) |

### The architecture story

`/architecture` is a scroll-driven storytelling page. A pinned live 3D camera path runs alongside sections on:

- vision, with elevation drawings and design philosophy;
- material swatches and the interior schemes;
- lifestyle and amenities;
- an interactive location map;
- sustainability targets;
- a live availability board;
- the sales inquiry form.

![Scrolling through the architecture story page](docs/gifs/10-architecture-story-scroll.gif)

### Without 3D, and on phones

`/residences` is an accessible 2D property browser with every level, floor plan, filter and sales action. It loads automatically when WebGL isn't available. Each of the 67 residences also has a static detail page. On phones the showroom changes layout:
- panels become bottom sheets;
- the elevator panel becomes a compact column;
- 3D labels stay on screen;
- the walkthrough uses a joystick.

| 2D browser | Residence page |
| --- | --- |
| ![2D residences browser](docs/images/39-residences-browser.png) | ![Static residence detail page](docs/images/41-residence-detail-page.png) |

| | | | |
| --- | --- | --- | --- |
| ![Mobile hero](docs/images/50-mobile-hero.png) | ![Mobile floor plan](docs/images/51-mobile-floor-plan.png) | ![Mobile residence sheet](docs/images/52-mobile-residence-sheet.png) | ![Mobile virtual tour](docs/images/53-mobile-virtual-tour.png) |

More screenshots, every GIF and both videos are in the **[gallery](docs/README.md)**.

## Features

**3D showroom**
- Procedural 20-level tower with a lobby podium, rooftop pool, landscaped site, city blocks, traffic, trees and a bay.
- Level hover with tooltip, a synced elevator panel, and cinematic floor transitions with a façade cutaway.
- Furnished dollhouse floors in isometric or top-down view, with optional architectural dimensions and room labels.
- Residence focus with unit outlines, labels and availability marks.
- First-person walkthrough:
  - collisions, doors, lights, curtains and material changes;
  - three themes, field-of-view control, a mini-map and a guided tour.
- Exploded structure view with layer toggles and separation control.
- Amenity fly-throughs.
- Time of day: a slider, six presets and an automatic cycle; night lighting and window glow.
- Viewing angles, orbit, pan, zoom and fullscreen; a camera that clears the side panels.
- Graphics quality: Auto, Low, Medium, High and Ultra. Auto steps down when the frame rate drops.

**Sales**
- Search and filters synchronised with the 3D model, with sorting; comparison of up to three residences; saved homes.
- Mortgage calculator, viewing, inquiry and reservation forms, and contact channels.
- SVG floor-plan downloads and generated PDF brochures.
- Form API with zod validation, a honeypot, rate limiting, a JSON Lines store and a signed webhook.
- Reservation requests never change availability by themselves.

**Site**
- Every exploration step has a shareable URL and works with the Back button.
- Scroll-driven `/architecture` story page, accessible 2D browser and 67 static residence pages.
- Responsive from 360 px phones to wide desktops.
- Keyboard shortcuts, screen-reader announcements and reduced-motion support.
- Automatic WebGL fallback and recovery from a lost GPU context.

## Tech stack

| Area | Libraries |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19, TypeScript |
| 3D | [Three.js](https://threejs.org) r187, [React Three Fiber](https://r3f.docs.pmnd.rs), [Drei](https://drei.docs.pmnd.rs), [React Three Postprocessing](https://react-postprocessing.docs.pmnd.rs) (N8AO, bloom, SMAA, tone mapping) |
| Motion | [GSAP](https://gsap.com) (camera choreography, ScrollTrigger), [Framer Motion](https://motion.dev) (interface) |
| State and data | [Zustand](https://zustand.docs.pmnd.rs), [zod](https://zod.dev) |
| Styling and icons | [Tailwind CSS 4](https://tailwindcss.com), [Lucide](https://lucide.dev) |
| Documents | [pdf-lib](https://pdf-lib.js.org) (brochures), hand-written SVG plan renderer |
| Models | GLB with Draco or Meshopt compression (optional) |

## Getting started

Requirements: **Node.js 20.9 or newer** (developed on Node 24 with npm 11).

```bash
git clone https://github.com/JonathanClintonW/aurel-property-website.git
cd aurel-property-website
npm install          # also copies the Draco decoders into public/draco
npm run dev          # http://localhost:3420
```

Production build:

```bash
npm run build
npm run start        # http://localhost:3420
```

Type checking: `npm run typecheck`.

`next/font` downloads the Cormorant Garamond and Manrope fonts from Google Fonts at build time, so the first build needs network access.

### Configuration

Everything is optional; the site runs without any configuration. Copy `.env.example` to `.env.local` and set what you need:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public URL used in metadata and in brochure links |
| `NEXT_PUBLIC_SALES_EMAIL`, `NEXT_PUBLIC_SALES_PHONE`, `NEXT_PUBLIC_WHATSAPP_NUMBER` | Contact buttons; each appears only when set |
| `SALES_WEBHOOK_URL` | Forwards every submission as JSON (Slack, Zapier, Make, n8n, a CRM) |
| `SALES_WEBHOOK_SECRET` | Signs webhook requests with `X-Aurel-Signature: sha256=<HMAC of the body>` |
| `SUBMISSIONS_DIR`, `SUBMISSIONS_FILE_STORE` | Where submissions are stored as JSON Lines (default `.data/`), or `false` to turn the file store off on read-only hosts |
| `NEXT_PUBLIC_BUILDING_MODEL_URL` | Loads a GLB building model instead of the procedural tower |

Never commit `.env.local`; it is already in `.gitignore`.

## Routes and deep links

| Route | What it is |
| --- | --- |
| `/` | The 3D showroom (building → level → residence → interior, exploded structure, amenities) |
| `/architecture` | Scroll-driven architectural story |
| `/residences` | Accessible 2D property browser (also used automatically when WebGL is unavailable) |
| `/residences/[code]` | Static detail page for each residence, e.g. `/residences/12B` |
| `/api/inventory` | Inventory JSON (building, floors, units, amenities) |
| `/api/floorplans/[code]` | SVG floor plan download (`?inline=1` to view it in the browser) |
| `/api/brochure/[code]` | Generated PDF brochure |
| `/api/inquiries`, `/api/viewings`, `/api/reservations` | Validated form endpoints (POST) |

Every exploration step updates the URL:

| URL | Opens |
| --- | --- |
| `/?level=12` | Level 12 floor plan |
| `/?residence=12B` | Residence 12B |
| `/?residence=12B&view=tour` | First-person tour of 12B |
| `/?view=structure` | Exploded structure view |
| `/?view=amenities&amenity=pool` | Amenities, flying to the rooftop pool |

## Controls

| Input | Action |
| --- | --- |
| Drag / one finger | Orbit |
| Right-drag / two fingers | Pan (kept within the site) |
| Scroll / pinch | Zoom |
| Hover a level | Highlight and tooltip |
| Click a level (tap twice on touch) | Open its floor plan |
| `←` `→` | Rotate |
| `+` `−` | Zoom |
| `R` | Reset the view |
| `↑` `↓` | Previous / next level |
| `E` | Exploded view |
| `N` | Day / night |
| `F` | Fullscreen |
| `/` | Search |
| `?` | Help |
| `Esc` | Back one step (interior → residence → level → building) |
| `W` `A` `S` `D` / arrows, `Shift` | Walk inside a residence (touch: joystick, drag to look) |

Availability is always shown with text and shape as well as colour: available ● (green), reserved ■ (amber), sold ◆ (muted, hatched in plans), selected (champagne gold).

## How it works

```
src/
  app/                     Next.js App Router pages and API routes
  lib/
    architecture/          Real-world dimensions and the floor-plan generator (single source of truth)
    inventory/             Data model, sample inventory provider, amenities
    plan/                  2D plan geometry and SVG renderer (plans, mini-map, downloads, PDFs)
    forms/ server/         Shared zod schemas, submission store, webhook, rate limiting, PDF brochure
    filters.ts mortgage.ts format.ts quality.ts sceneBus.ts
  store/useAurelStore.ts   Zustand store: exploration state machine, URL sync, filters, saved, compare, interior state
  three/                   3D layer
    assets.ts              Loading pipeline (fonts, inventory, textures, geometry, optional GLB, interiors)
    director.ts            Camera and scene choreography for every mode change (GSAP)
    geometry/              Procedural builders: tower, roof, podium, site, city, furniture, interiors
    components/            R3F scene: Tower, FloorLayoutScene, InteriorWalkthrough, lighting, environment, effects, ...
  components/
    showroom/              Interface: loading screen, hero, floor selector, toolbar, panels, walkthrough
    sales/ forms/ plan/    Search and filters, comparison, saved homes, mortgage calculator, forms, plans
    story/                 /architecture scroll story
    fallback/              2D property browser
docs/                      Screenshots, GIFs and videos
```

### One source of truth for the floor plans

`src/lib/architecture/layouts.ts` describes each floor template — Residences (levels 1–10), Sky Residences (11–17) and Penthouses (18–20) — as façade, hall and service bands of rooms. Walls, party walls, door positions, glazing, balcony sliders and unit outlines are computed from how rooms touch. The same data drives:

- the 3D dollhouse floors and furnished interiors;
- walkthrough collisions and room-to-room navigation;
- inventory areas, bedroom and bathroom counts;
- SVG plans, the mini-map and the PDF brochure plans.

### Exploration state machine

The store holds one navigation state — `BUILDING`, `FLOOR`, `APARTMENT`, `WALKTHROUGH`, `EXPLODED` or `AMENITIES` — normalised by `navigate()`. Invalid combinations are rejected, and selections are cleared when the level or residence changes. Every change pushes a URL, is announced to screen readers and triggers `runTransition()` in `three/director.ts`.

The director computes target values for every level (lift, façade cut, interior reveal, visibility) and every residence (focus, fade), then tweens them **from their current values** with GSAP, alongside a separate camera timeline. A new navigation stops the previous timelines, and orbiting during a move cancels only the camera tween, so transitions can be interrupted and reversed at any point. The exterior-to-floor sequence:

1. Lock onto the level and fade the interface.
2. Rotate and rise, like an elevator.
3. Lift the floors above away, staggered.
4. Sweep a clip plane down to remove the level's façade, with a gold section line.
5. Tilt into an isometric view.
6. Grow the walls and furniture in.
7. Show unit outlines and labels, then the floor panel.

### Rendering and performance

- **Lighting and materials:**
  - physically based materials;
  - a time-of-day sky shader re-baked into a PMREM environment map;
  - a sun with shadows, re-fitted around the selected floor for crisp interior shadows, plus moonlight;
  - a fixed-size pool of interior point lights, so entering a floor never recompiles shaders;
  - night window glow.
- **Post-processing:** N8AO, bloom, ACES tone mapping, SMAA and vignette, depending on quality. Depth of field is used only during the intro.
- **Quality presets** set:
  - device pixel ratio and multisampling;
  - shadow map size and environment resolution;
  - post-processing and ambient occlusion;
  - tree, city and traffic density;
  - the light-pool size.
- **On-demand rendering** (`frameloop="demand"`): frames are drawn only while something moves.
- **Fewer draw calls:** trees, traffic and city blocks are instanced, and each floor's geometry is merged by material (about 10 draw calls per level).
- **Level of detail:**
  - interiors are built only for the selected floor, and prepared in idle time for the floor you're likely to open next;
  - lobby furniture is drawn only up close;
  - the city has near and far sets.
- **Raycasting** hits simple invisible volumes, not detailed meshes. GPU memory is released when caches evict.

## Customising

### Replace the procedural tower with a real model

1. Export a `.glb` in **metres, Y-up**, with the tower centred on the origin, the main façade facing **+Z**, and the ground at `y = 0`.
2. Name one node per level: `Level_G` (or `Lobby`), `Level_01` … `Level_20` (or `Floor_1`), and `Level_R` (or `Roof`). Each level node must contain only that level's geometry, with its origin at the level's finished floor height (`6.4 m + (n − 1) × 3.4 m` in the demo; change `src/lib/architecture/constants.ts` if your building differs).
3. Optionally compress with Draco or Meshopt, e.g. `gltf-transform optimize in.glb out.glb --compress draco`. Both decoders are wired in.
4. Put the file in `public/models/` (or on a CDN), set `NEXT_PUBLIC_BUILDING_MODEL_URL=/models/your-tower.glb`, and rebuild.

`src/three/components/BuildingModel.tsx` maps the level nodes onto the same animation registry, clip planes and hit volumes. Hover, floor selection, the façade cutaway, the exploded view and URLs keep working, and the procedural interiors are placed inside the selected level. If the model fails to load, the showroom falls back to the procedural tower.

To change the floor plans themselves, edit the band specs in `layouts.ts`; walls, doors, furniture, collisions, plans and areas regenerate automatically.

### Connect real inventory

The 3D and interface layers never import the sample data directly. They read from the store, which loads `/api/inventory`, which calls the active `InventoryProvider` (`src/lib/inventory/index.ts`):

```ts
interface InventoryProvider {
  id: string;
  getInventory(): Promise<Inventory>;
  requestReservation(input): Promise<ReservationResult>;
}
```

Implement it against your CRM or ERP and register it with `setInventoryProvider()`. Units reference their plan template through `layout: { template, unit }`, so a new building needs matching templates in `layouts.ts`.

Reservation requests **never** change availability on their own. The sample provider always answers `pending_confirmation`, or 409 when the residence is not available. A real provider decides when a unit becomes reserved, and the interface tells the visitor that availability is unchanged until a sales advisor confirms.

### Forms and integrations

- Shared zod schemas validate on the client and on the server. Each form has a honeypot field and an in-memory rate limit: 8 requests per 10 minutes per IP, then 429.
- Submissions are appended as JSON Lines to `SUBMISSIONS_DIR`. If neither the file store nor the webhook succeeds, the API returns 503.
- With `SALES_WEBHOOK_SECRET` set, webhook requests carry an HMAC-SHA256 signature of the raw body.

## Accessibility

- Every residence, plan and sales action is also available without 3D at `/residences`.
- Keyboard access throughout: a roving-focus elevator panel, unit lists in the floor panel, shortcuts, and `Esc` to go back.
- Labelled controls, polite live announcements of mode changes, and focus-managed dialogs.
- Status is never shown by colour alone.
- `prefers-reduced-motion` turns camera flights into instant cuts and disables idle rotation, scroll scrubbing and parallax.
- If WebGL is unsupported, the 2D browser is shown automatically; if the GPU context is lost, a recovery dialog appears.

## Testing and browser support

The type check (`tsc --noEmit`) and production build (`next build`, 73 static pages) both pass. The production build was exercised in headless Chrome with real GPU rendering:
- loading and intro;
- floor hover and selection;
- top-down plans with dimensions;
- residence focus;
- walkthrough with walking, looking and theme changes;
- `Esc` back through every level;
- exploded view with layer toggles;
- day, sunset and night;
- amenity flights;
- search with 3D highlighting, and comparison;
- deep links and browser Back;
- a viewing-form submission;
- the reservation API (pending, and 409 for sold units);
- PDF and SVG downloads;
- the story page;
- reduced motion;
- the no-WebGL fallback;
- the GLB replacement path.

A layout audit at seven widths, from 1920 px down to 360 px, found no text overflowing its container. No console errors remained.

Not yet tested: Safari and iOS devices, Firefox, low-end Android GPUs, and a live webhook endpoint.

## License and credits

Released under the [MIT License](LICENSE) © 2026 [JonathanClintonW](https://github.com/JonathanClintonW).

Built with:
- Next.js and React;
- Three.js, React Three Fiber, Drei and React Three Postprocessing;
- GSAP and Framer Motion;
- Tailwind CSS, Zustand, Lucide, zod and pdf-lib.

Each dependency is used under its own license. The Draco decoders are copied from the `three` package at install time and are not stored in this repository. Cormorant Garamond and Manrope are served through `next/font` under the SIL Open Font License.

All 3D geometry, textures, drawings and data are generated by this project. The AUREL brand, the tower and Port Calder are fictional.
