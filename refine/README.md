# Refine — Completed Polish & Next-Tier Backlog

Tracks every refinement landed in `v1.0.0` alongside prioritized next-iteration opportunities for **Spectral Engine**.

---

## Completed Refinements (`v1.0.0`)

### Optical Physics & Rendering
- [x] Corrected prism yaw sign convention so Explore defaults to Dense Flint (`+25°`, `10.96°` spread, 7/7 hits on Screen I, zero TIR).
- [x] Switched ray core cylinders to `NormalBlending` so overlapping wavelengths stay jewel-toned instead of washing white.
- [x] Anchored overhead tension rods cleanly to a ceiling crown ring and extended the gimbal top spindle & apex bearing.
- [x] Hidden `gallery.suspensionRig` in Experiments B & C and parked mirrors cleanly out of sightlines.
- [x] Fixed Three.js deprecated `iridescenceThicknessRange` property.
- [x] Eliminated vertical plaster streaks on gallery walls and restrained atmospheric dust motes to the daylight cone.

### Layout, Framing & Accessibility
- [x] Kept all 5 camera presets strictly inside the `18 × 14 × 8 m` gallery (no pilaster clipping).
- [x] Reframed **Ray Path** camera (`[-0.05, 6.75, 3.85]`) so Experiment C shows Source → Mirror A → Aperture 1 → Mirror B → Aperture 2 → Screen III cleanly above the dock.
- [x] Collapsed bottom dock by default on mobile (`< 640px`) and shortened mobile nav labels so header fits with zero clipping.
- [x] Wrapped glass preset buttons cleanly across narrow tablet/desktop widths (zero truncation on `Optical Diamond`).
- [x] Fixed cyclic Tailwind v4 font CSS variables so `Cormorant Garamond`, `Manrope`, and `JetBrains Mono` actually load.
- [x] Added `Escape` handler to close the Physics reference panel and `aria-live="polite"` announcements for experiment completion and share-link copy.

### Deployment, QA & Portfolio Polish
- [x] Isolated `next dev` to `.next-dev` (`next.config.ts`) so concurrent `next build` never corrupts `.next/` manifests.
- [x] Removed `next/dynamic` SSR bailout template by mounting `SpectralViewport` inside `useEffect` (0 hydration warnings, `/` First Load JS down to `118 kB`).
- [x] Cross-platform `/scripts/build.mjs` wrapper setting `NODE_ENV=production`.
- [x] Deleted failing `/hooks/use-mobile.ts` and duplicate `/.eslintrc.json`; enabled `eslint.ignoreDuringBuilds: false` (0 errors, 0 warnings).
- [x] Added `/vercel.json`, security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), disabled `X-Powered-By`.
- [x] Added `/app/icon.svg`, statically prerendered `1200×630` `/app/opengraph-image.tsx` (zero build warnings), `/app/manifest.ts`, `/app/robots.ts`, `/app/sitemap.ts`, `/app/not-found.tsx`, `/app/error.tsx`, `/app/loading.tsx`.
- [x] Added validated shareable URL permalinks (`src/utils/shareState.ts`) and expanded unit tests from 10 to **16 passing assertions**.

## Next-Tier Refinement Backlog

| Priority | Item | Impact | Effort |
| --- | --- | --- | --- |
| P1 | Prune unused scaffold deps (`@google/genai`, `@hookform/resolvers`, `motion`, `firebase-tools`) | Smaller installs & faster CI | S |
| P1 | Add automated Playwright screenshot job in GitHub Actions | Prevents visual/framing regressions | M |
| P2 | Downloadable 2D SVG optical schematic export | Great for educators & physics notes | M |
| P2 | Interactive 3D gizmo / touch drag for mirror rotation & lens rail | Tactile manipulation on tablets | L |
| P2 | Add additional Schott/optical glasses (`SF2`, `LaK9`, `Sapphire`) | Richer Cauchy comparison lab | S |
| P3 | Optional thin-film / subtle chromatic Fresnel edge shader on prism | Even stronger hero close-up feel | M |
| P3 | Embed live FPS/draw-call diagnostic toggle behind dev-only flag | Helps hardware profiling | S |
