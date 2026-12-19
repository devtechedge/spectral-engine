# Journey — Building Spectral Engine

A chronological log of how **Spectral Engine** evolved from concept to a verified, portfolio-grade interactive 3D optical laboratory.

---

## Phase 1 — Pure Geometric-Optics Foundation
- Built an independent, testable TypeScript optics engine under `src/optics/` (`types.ts`, `math.ts`, `tracer.ts`).
- Implemented 3D vector reflection, Snell's law refraction with total internal reflection (TIR), Cauchy dispersion across 4 optical glasses, minimum-deviation prism math, and the thin-lens equation (`1/f = 1/dₒ + 1/dᵢ`).
- Defined shared physical constants (`GALLERY`, `SCREEN_DIMS`, `MIRROR_DIMS`, `EXP_C_APERTURES`) so rendered geometry matches simulated ray intersections exactly.

## Phase 2 — Art Deco Gallery & Multi-Part Instruments
- Generated every texture procedurally via HTML5 Canvas (`src/scene/textures.ts`) and built a physically based material library (`src/scene/materials.ts`) with hardware/software WebGL fallbacks.
- Constructed the `18 × 14 × 8 m` gallery (`src/scene/gallery.ts`): instanced fluted pilasters, ribbed skylight oculus, volumetric daylight shaft shader, central engraved optical table, framed scientific wall charts, walnut display cabinets, and restrained atmospheric dust.
- Modeled multi-part instruments (`src/scene/instruments.ts`): suspended brass-gimbal prism, finned collimated white-light source with iris, dual-bar optical rail with `LatheGeometry` converging/diverging lens, articulated plane mirrors A & B, concave mirror dish, aperture rings, and calibrated Screens I–III.
- Implemented a pooled zero-GC ray renderer (`src/scene/rayRenderer.ts`).

## Phase 3 — Modes, Controls & First Browser QA Rounds
- **Round 1 Fixes:** Repositioned parked mirrors so they stopped blocking the collimator beam and spectrum fan; anchored tension rods cleanly to a ceiling crown ring and extended the gimbal top spindle; toned down dust motes; eliminated vertical streaks on plaster walls; fixed Three.js `iridescenceThicknessRange` deprecation warning.
- **Prism Sign Fix:** Caught and corrected a flipped sign in `computeOptimalPrismYawDeg`, switched Explore default to Dense Flint (`N-SF11`, `yaw = +25°`, `10.96°` spread, 7/7 hits on Screen I), and switched ray cores to `NormalBlending` to preserve jewel-toned spectral separation.
- **Round 2 Fixes:** Pulled all camera presets strictly inside gallery walls (fixing pilaster clipping); grouped ceiling suspension into `gallery.suspensionRig` to hide it in Experiments B & C; hid mirrors in Experiment B; shortened mobile header labels (`Spectral`, `Explore`, `Labs`, `Free`); rendered synchronously on resize in software WebGL.
- **Round 3 Fixes:** Adjusted **Ray Path** camera (`[-0.05, 6.75, 3.85]`) so Experiment C frames Source, Mirror A, Aperture 1, Mirror B, Aperture 2, and Screen III cleanly above the dock; collapsed the mobile dock by default; allowed glass preset buttons to wrap without truncation.

## Phase 4 — Deployment & Hydration Hardening
- **Build Isolation:** Diagnosed concurrent `next dev` / `next build` races overwriting `.next/routes-manifest.json` and causing `Invariant: no direct app page entry found for /_not-found`. Isolated `next dev` into `.next-dev` via phase-aware `distDir` in `next.config.ts` and forced `NODE_ENV=production` in `scripts/build.mjs`.
- **Hydration Determinism:** Removed the `next/dynamic(..., { ssr: false })` `BAILOUT_TO_CLIENT_SIDE_RENDERING` template boundary by loading `SpectralViewport` via dynamic `import()` inside `useEffect`, making SSR and initial client HTML 100% identical with zero console errors or warnings.

## Phase 5 — Flagship GitHub & Vercel Audit Pass
- Authored an exhaustive QA / Product / VC / Engineering Manager audit prompt (`/docs/AUDIT_AND_EXECUTION_PROMPT.md`).
- Eliminated unused failing `/hooks/use-mobile.ts` and legacy `/.eslintrc.json`; enabled ESLint during production builds; added `vercel.json`, `.github/workflows/ci.yml`, PR template, Dependabot config, MIT `LICENSE`, and `docs/DEPLOYMENT.md`.
- Fixed cyclic Tailwind v4 font CSS variables so Cormorant Garamond, Manrope, and JetBrains Mono resolve cleanly.
- Added `/app/icon.svg`, statically prerendered 1200×630 `/app/opengraph-image.tsx` (zero build warnings), `/app/manifest.ts`, `/app/robots.ts`, `/app/sitemap.ts`, `/app/error.tsx`, and `/app/loading.tsx`.
- Built validated shareable URL permalinks (`src/utils/shareState.ts`), a non-blocking **Share** copy button, `Escape` key closing, `aria-live="polite"` experiment completion announcements, and expanded the unit test suite from 10 to **16 passing tests**.
- Updated knowledge base docs (`/dev-memory`, `/curator`, `/journey`, `/learn`, `/oss`, `/refine`, `/github-repo-presentation`) and standard OSS governance files.

## Remaining External Milestone
- Publishing the repository to `github.com/devtechedge/spectral-engine` and deploying with `npx vercel --prod` from a local authenticated machine (documented in `docs/DEPLOYMENT.md`).
